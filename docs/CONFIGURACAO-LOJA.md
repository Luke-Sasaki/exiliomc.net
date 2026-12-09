# Preparar a loja VIP do ExilioMC

Este projeto ainda não está conectado a uma loja ou servidor de Minecraft. Use este roteiro depois de criar a loja Tebex e configurar o servidor Paper/Purpur.

## Entrega automática

1. Crie a loja no Tebex e configure o domínio personalizado `loja.exiliomc.net` seguindo as instruções exibidas no painel.
2. Instale o plugin oficial Tebex e LuckPerms no servidor. Vincule o servidor pelo fluxo oficial do Tebex; não publique nem coloque a chave de servidor no site.
3. Crie um grupo LuckPerms sem permissões de staff, por exemplo `apoiador`:

   ```text
   lp creategroup apoiador
   ```

4. No pacote VIP do Tebex, adicione um comando de console para aplicar o grupo temporariamente. Exemplo para um pacote de 30 dias:

   ```text
   lp user {username} parent addtemp apoiador 30d
   ```

   Confirme no painel Tebex que `{username}` corresponde ao identificador do jogador configurado para a loja antes de ativar o pacote. Não deixe o placeholder como texto literal.

5. Teste com uma compra de baixo valor ou pacote de teste e confirme: pagamento aprovado, grupo entregue, prazo de expiração e registro do pedido no Tebex. Só então publique a loja.

## Segurança e benefícios

- Nunca dê `*`, `op`, permissões administrativas ou comandos de staff a um grupo vendido.
- Mantenha os grupos sem permissões até definir exatamente os benefícios. Prefira cosméticos e identificação visual; não venda poder de combate nos mundos Survival Red, Survival Blue, Hardcore Éden ou Semi-Anarquia Vígríðr.
- Use o fluxo de checkout e reembolso do Tebex. Não processe nem armazene dados de cartão no site estático.
- Confirme que o nome Java usado no checkout corresponde à conta do jogador no servidor; não confie apenas em um nome digitado livremente.
- Publique preço, duração, benefícios, regras de reembolso e canal de suporte antes de aceitar pagamentos.

## O que falta configurar

- Criar a conta e a loja Tebex; obter e apontar o destino de `loja.exiliomc.net`.
- Configurar no provedor de domínio os registros DNS e a hospedagem de `exiliomc.net`, `wiki.exiliomc.net` e `regras.exiliomc.net`; use os destinos indicados por cada serviço, sem adivinhar valores.
- Instalar Paper/Purpur, LuckPerms e o plugin oficial Tebex no host do Minecraft.
- Definir o IP/hostname e a versão do servidor.
- Definir preços, duração e benefícios finais dos pacotes.
- Finalizar as regras de PvP, invasões, roubo, griefing e zonas seguras na Semi-Anarquia Vígríðr, além das diferenças entre Survival Red e Blue.

Não envie senhas, tokens ou chaves de servidor no chat nem os salve neste repositório.
