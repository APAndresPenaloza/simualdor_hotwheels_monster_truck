# Simulador de monster trucks

Simulador 3D de tres pistas de cartón para monster trucks de juguete (escala 1:64): el **Circuito de las Curvas**, la
**Bajada del Cañón de Lava** y la **Arena Libre**. Cada carrito trae el eje un poco torcido, así que se va de lado,
rebota y a veces se voltea; corren hasta cuatro a la vez.

La página tiene **usuarios**: un adulto inicia sesión con su cuenta Microsoft de la universidad y cada niño escoge su
usuario. Cada usuario recibe un id propio (por ejemplo `HW-K7M2Q`) y guarda:

- sus carritos, con nombre, color y medidas (largo, ancho, alto, llanta, entre ejes, cuánto se tuerce y cuánto rueda);
- la foto de cada carrito;
- el resultado de cada carrera (pista, ganador, puestos, tiempos y cómo terminó cada uno).

Todo eso se guarda en la carpeta **simulador_HW_MT_LL** de OneDrive o SharePoint. Sin sesión, se guarda en el
navegador del equipo.

## 1. Publicar la página (GitHub Pages)

1. En este repositorio: **Settings › Pages**.
2. En *Build and deployment*, *Source*: **Deploy from a branch**; *Branch*: **main** y **/ (root)**; **Save**.
3. En uno o dos minutos queda en
   **https://apandrespenaloza.github.io/simualdor_hotwheels_monster_truck/**

Si le cambias el nombre al repositorio, cambia esa dirección, y también hay que cambiarla en el paso 2.

## 2. Conectar la cuenta Microsoft de la universidad

Mientras `clienteId` esté vacío en `config.js`, la página funciona, pero todo queda en el navegador de cada equipo.
Para guardar en la carpeta hay que registrar la página en Microsoft Entra (se hace una sola vez):

1. Entra a <https://entra.microsoft.com> con la cuenta de la universidad › **Aplicaciones › Registros de
   aplicaciones › Nuevo registro**.
2. Nombre: `Simulador de monster trucks`. *Tipos de cuenta compatibles*: **solo las cuentas de este directorio
   organizativo**.
3. *URI de redirección*: plataforma **Aplicación de página única (SPA)**, y la dirección de la página, con la barra
   del final: `https://apandrespenaloza.github.io/simualdor_hotwheels_monster_truck/`. **Registrar**.
4. En **Permisos de API › Agregar un permiso › Microsoft Graph › Permisos delegados**, agrega **Files.ReadWrite.All**
   (*User.Read* ya viene). Son permisos *delegados*: la página solo puede tocar lo que la persona que entró ya puede
   ver o editar.
5. En **Información general** copia el *Id. de aplicación (cliente)* y el *Id. de directorio (inquilino)* y pégalos en
   `config.js`:

   ```js
   clienteId: "00000000-0000-0000-0000-000000000000",
   inquilinoId: "00000000-0000-0000-0000-000000000000",
   ```

   Esos dos ids no son secretos: cualquier página que usa una cuenta Microsoft los lleva a la vista.
6. Sube el cambio (commit) y abre la página: aparece **Iniciar sesión con Microsoft**.

**Si la universidad no deja hacerlo.** En muchas universidades solo la oficina de sistemas puede registrar aplicaciones,
o al entrar Microsoft dice que «se necesita la aprobación de un administrador». Pídeselo a sistemas con estos datos:
aplicación de página única, la dirección de redirección del paso 3, permisos delegados *User.Read* y
*Files.ReadWrite.All*, y que den el consentimiento de administrador si su política lo exige.

Microsoft puede pedir que el adulto entre otra vez más o menos cada día: es normal en este tipo de páginas.

## 3. La carpeta

Al entrar, la página busca la carpeta **simulador_HW_MT_LL** en el OneDrive de quien inició sesión, aunque esté dentro
de otras carpetas. Si no la encuentra, ofrece **crearla** o **pegar el enlace** de una carpeta compartida (por ejemplo,
si la carpeta es de otra persona). El enlace debe permitir **editar**. El enlace queda guardado solo en ese navegador,
nunca en este repositorio, que es público.

Lo que se guarda adentro:

```
simulador_HW_MT_LL/
├── usuarios.json                  la lista: id, apodo y grupo de cada usuario
├── usuarios/HW-XXXXX.json         cada usuario con sus carritos y medidas
├── fotos/HW-XXXXX/<carrito>-….jpg las fotos, achicadas a 480 px (unos 50 KB)
└── carreras/HW-XXXXX/2026-12.json las carreras de cada mes
```

Si dos equipos guardan a la vez, no se pisan: la página vuelve a leer y junta los cambios.

## 4. Topes

Están en `config.js`:

| Ajuste | Valor | Qué hace |
|---|---|---|
| `limiteGB` | 2 | Tope de la carpeta. Al llegar, deja de subir fotos y carreras hasta que se borre algo. En 2 GB caben unas 40 000 fotos. |
| `maxCarritos` | 40 | Carritos por usuario. |
| `maxCarrerasPorMes` | 2000 | Carreras guardadas por usuario cada mes. |

Un OneDrive de universidad suele tener 1 TB o menos, por eso el tope está en gigabytes y no en terabytes. La barra de
**Dónde se guarda** muestra cuánto se ha usado.

## 5. Sin cuenta Microsoft (en casa)

Todo funciona igual, guardado en el navegador. Con **Hacer una copia** se baja un archivo con los usuarios, fotos y
carreras; con **Cargar una copia** se recupera en otro equipo. Un adulto con sesión iniciada puede cargar esa copia para
pasarla a la carpeta, o usar **Subir lo de este navegador a la carpeta** en el equipo donde se jugó.

## 6. Privacidad y cuidados

- Usa apodos, no el nombre completo de un niño, y fotos donde salga solo el carrito.
- Los datos no están en este repositorio: están en la carpeta, y los ve quien tenga acceso a ella.
- La página no usa cookies de seguimiento ni carga nada de otros sitios, salvo Microsoft para entrar y para la carpeta.
- Los carritos traen piezas pequeñas: no son para menores de 3 años. El bisturí y la silicona caliente para armar las
  pistas los usa un adulto.

## 7. Probarla en el computador

```
python3 -m http.server 8000
```

y abre <http://localhost:8000/>. Para iniciar sesión desde ahí, agrega también `http://localhost:8000/` como URI de
redirección en el registro de Entra.

## Licencias

Diseño original para carritos Hot Wheels Monster Trucks 1:64 y parecidos; no es un producto de Mattel ni usa sus
logos o personajes. Incluye [three.js](https://threejs.org) (MIT, `vendor/three.LICENSE.txt`),
[MSAL.js](https://github.com/AzureAD/microsoft-authentication-library-for-js) 4.30.0 (MIT,
`vendor/msal-browser.LICENSE.txt`) y la fuente Lilita One (SIL Open Font License, `vendor/OFL-LilitaOne.txt`).
