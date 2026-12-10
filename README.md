<h1>Learn CPNB </h1>
<a href="https://informaticon2025-creator.github.io/LearnCPNB/" target="_blank">
  <img src="https://raw.githubusercontent.com/informaticon2025-creator/LearnCPNB/refs/heads/main/assets/cpnb-emblem.png" width="140" alt="">
</a>

## Páginas para compartir noticias

Las redes sociales leen los metadatos Open Graph del HTML sin ejecutar JavaScript.
Después de agregar o modificar noticias, ejecuta `npm run generate:news` para
generar `page/noticia-<id>.html` con el título y la descripción de cada noticia, usando
`assets/IMGCMP.jpg` como ilustración de las vistas previas sociales. Incluye las páginas
generadas en la publicación para que las vistas previas puedan mostrar la imagen. El
dominio público predeterminado es `https://informaticon2025-creator.github.io/LearnCPNB/`;
define `SITE_URL` si publicas el sitio en otro dominio.
