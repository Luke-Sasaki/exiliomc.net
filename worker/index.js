const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Vary": "Origin",
};
const VOTE_WORLDS = new Set(["red", "blue", "eden", "vigridr"]);

function jsonResponse(body, status, origin, env) {
  const headers = new Headers(JSON_HEADERS);
  if (origin === env.ALLOWED_ORIGIN) {
    headers.set("Access-Control-Allow-Origin", env.ALLOWED_ORIGIN);
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function corsHeaders(origin, env) {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  });
  if (origin === env.ALLOWED_ORIGIN) {
    headers.set("Access-Control-Allow-Origin", env.ALLOWED_ORIGIN);
  }
  return headers;
}

function bytesToHex(bytes) {
  return [...new Uint8Array(bytes)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hashIp(ip, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return bytesToHex(await crypto.subtle.sign("HMAC", key, encoder.encode(ip)));
}

async function verifyTurnstile(token, ip, env) {
  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET,
    response: token,
    remoteip: ip,
  });
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });
  if (!response.ok) {
    throw new Error("Falha ao validar a verificação anti-robô.");
  }
  const result = await response.json();
  return result.success && result.hostname === env.TURNSTILE_HOSTNAME;
}

function getClientIp(request) {
  return request.headers.get("CF-Connecting-IP");
}

async function handleVoteStatus(request, env, origin) {
  const ip = getClientIp(request);
  if (!ip) {
    return jsonResponse({ error: "Não foi possível identificar a conexão." }, 400, origin, env);
  }
  const ipHash = await hashIp(ip, env.IP_HASH_SECRET);
  const row = await env.DB.prepare(
    "SELECT next_vote_at FROM vote_cooldowns WHERE ip_hash = ?",
  ).bind(ipHash).first();

  if (!row || row.next_vote_at <= Math.floor(Date.now() / 1000)) {
    return jsonResponse({ eligible: true }, 200, origin, env);
  }
  return jsonResponse({ eligible: false, nextVoteAt: row.next_vote_at }, 200, origin, env);
}

async function handleVote(request, env, origin) {
  const ip = getClientIp(request);
  if (!ip) {
    return jsonResponse({ error: "Não foi possível identificar a conexão." }, 400, origin, env);
  }

  const rawBody = await request.text();
  if (rawBody.length > 1024) {
    return jsonResponse({ error: "Solicitação muito grande." }, 413, origin, env);
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Corpo JSON inválido." }, 400, origin, env);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return jsonResponse({ error: "Corpo JSON inválido." }, 400, origin, env);
  }

  const username = typeof payload.username === "string" ? payload.username.trim() : "";
  const world = typeof payload.world === "string" ? payload.world : "";
  const turnstileToken = typeof payload.turnstileToken === "string" ? payload.turnstileToken : "";
  if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) {
    return jsonResponse({ error: "Informe um nickname Java válido." }, 400, origin, env);
  }
  if (!VOTE_WORLDS.has(world)) {
    return jsonResponse({ error: "Escolha um mundo válido para votar." }, 400, origin, env);
  }
  if (!turnstileToken) {
    return jsonResponse({ error: "Conclua a verificação anti-robô." }, 400, origin, env);
  }

  const verified = await verifyTurnstile(turnstileToken, ip, env);
  if (!verified) {
    return jsonResponse({ error: "A verificação anti-robô não foi aprovada." }, 403, origin, env);
  }

  const ipHash = await hashIp(ip, env.IP_HASH_SECRET);
  const accepted = await env.DB.prepare(`
    INSERT INTO vote_cooldowns (ip_hash, username, world, last_vote_at, next_vote_at, total_votes)
    VALUES (?, ?, ?, unixepoch('now'), unixepoch('now') + 86400, 1)
    ON CONFLICT(ip_hash) DO UPDATE SET
      username = excluded.username,
      world = excluded.world,
      last_vote_at = unixepoch('now'),
      next_vote_at = unixepoch('now') + 86400,
      total_votes = vote_cooldowns.total_votes + 1
    WHERE vote_cooldowns.next_vote_at <= unixepoch('now')
    RETURNING next_vote_at, total_votes
  `).bind(ipHash, username, world).first();

  if (!accepted) {
    const cooldown = await env.DB.prepare(
      "SELECT next_vote_at FROM vote_cooldowns WHERE ip_hash = ?",
    ).bind(ipHash).first();
    return jsonResponse(
      { error: "Este IP já registrou um voto nas últimas 24 horas.", nextVoteAt: cooldown.next_vote_at },
      429,
      origin,
      env,
    );
  }

  return jsonResponse({
    accepted: true,
    username,
    world,
    nextVoteAt: accepted.next_vote_at,
  }, 201, origin, env);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const url = new URL(request.url);

    if (origin && origin !== env.ALLOWED_ORIGIN) {
      return new Response("Origem não permitida.", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
    }

    if (!env.DB || !env.IP_HASH_SECRET || !env.TURNSTILE_SECRET || !env.TURNSTILE_HOSTNAME || !env.ALLOWED_ORIGIN) {
      return jsonResponse({ error: "O serviço de votação não está configurado." }, 503, origin, env);
    }

    try {
      if (request.method === "GET" && url.pathname === "/votes/status") {
        return await handleVoteStatus(request, env, origin);
      }
      if (request.method === "POST" && url.pathname === "/votes") {
        return await handleVote(request, env, origin);
      }
      return jsonResponse({ error: "Rota não encontrada." }, 404, origin, env);
    } catch (error) {
      console.error("Vote API request failed:", error);
      return jsonResponse({ error: "Erro interno ao processar a votação." }, 500, origin, env);
    }
  },
};
