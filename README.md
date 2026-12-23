# Loja Natura Tododia

Site estático de venda de sabonetes Natura Tododia. O cliente monta a sacola e envia o pedido pelo WhatsApp.

## Rodar localmente

```powershell
cd c:\Users\s707145843\git\loja-natura
node server.js
```

Abra http://localhost:3000.

## O que editar

| O quê | Onde |
| --- | --- |
| Preço, estoque, nome e descrição dos produtos | `public/data/products.json` |
| Nome da loja e contatos do WhatsApp | `public/config.js` |
| Fotos | `public/img/` (e o campo `imagem` do produto) |

O estoque é mostrado no site e limita a quantidade na sacola, mas **não diminui sozinho**: depois de cada venda, atualize `estoque` em `products.json` e publique de novo.

## Publicar no Render

1. Envie esta pasta para um repositório no GitHub ou GitLab.
2. No Render: **New → Static Site**, escolha o repositório.
3. Em **Publish Directory** informe `public` (deixe o Build Command vazio).
   O arquivo `render.yaml` já traz essa configuração, se preferir usar **New → Blueprint**.
