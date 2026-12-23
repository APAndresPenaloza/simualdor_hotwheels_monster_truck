# Simulador de monster trucks

Simulador 3D de tres pistas de cartón para monster trucks de juguete (escala 1:64): el **Circuito de las Curvas**, la
**Bajada del Cañón de Lava** y la **Arena Libre**. Cada carrito trae el eje un poco torcido, así que se va de lado,
rebota y a veces se voltea; corren hasta cuatro a la vez.

La página tiene **usuarios**: cada niño escoge el suyo. Cada usuario recibe un id propio (por ejemplo `HW-K7M2Q`) y
guarda:

- sus datos: apodo, grupo y notas;
- sus carritos, con nombre, color y medidas (largo, ancho, alto, llanta, entre ejes, cuánto se tuerce y cuánto rueda);
- la foto de cada carrito;
- el resultado de cada carrera (pista, ganador, puestos, tiempos y cómo terminó cada uno).

Todo eso se guarda en la carpeta **simulador_HW_MT_LL** del disco D del PC, con un tope de 2 GB.

En el simulador, **Torneo** juega tantas rondas como carriles: en cada ronda todos pasan al carril de al lado, y gana
el que sume menos tiempo (el que no llega suma el tiempo del último que llegó más 1 s). Así ningún carril le da ventaja
a nadie. Las rondas siguen solas, con 5 segundos entre una y otra para ver el podio; **Pausar torneo** las detiene.
Las rondas se guardan con las carreras del usuario, y la última con la tabla y el campeón.

**Tuercas, el locutor**, presenta cada carrera y cuenta cómo terminó, con la voz en español del aparato (si la tiene).
Se apaga con **Narrador**, y **Voz del narrador** lo deja solo en texto. Tocarlo salta la presentación.

Página: **https://apandrespenaloza.github.io/simualdor_hotwheels_monster_truck/**

## 1. Guardar en el disco D del PC

Se hace en el PC, con **Chrome o Edge** (Firefox y los celulares no dejan que una página escriba en el disco).

1. Abre la página y toca **Guardar en una carpeta del PC**.
2. En la ventana que abre Windows, ve al disco **D:**, crea la carpeta `simulador_HW_MT_LL` (botón *Nueva carpeta*) y
   elígela. Si eliges otra carpeta, la página crea `simulador_HW_MT_LL` adentro.
3. Chrome pregunta si la página puede ver y editar los archivos de esa carpeta: dile que sí.

Al volver a abrir la página, Chrome puede pedir permiso otra vez: toca **Conectar la carpeta del PC** y, si aparece,
elige **Permitir en cada visita** para que no vuelva a preguntar.

Mientras la carpeta está desconectada, lo que se haga queda en el navegador; al conectarla, la página se lo pasa a la
carpeta y lo borra del navegador para que no se repita.

Lo que queda en la carpeta (son archivos que se pueden abrir con el Bloc de notas o el visor de fotos):

```
D:\simulador_HW_MT_LL\
├── usuarios.json                  la lista: id, apodo y grupo de cada usuario
├── usuarios\HW-XXXXX.json         cada usuario con sus carritos y medidas
├── fotos\HW-XXXXX\<carrito>-….jpg las fotos, achicadas a 480 px (unos 50 KB)
└── carreras\HW-XXXXX\2026-12.json las carreras de cada mes
```

Para hacer una copia de seguridad, basta con copiar esa carpeta. Si se borra o se mueve, la página lo dice y deja
elegirla otra vez.

## 2. Celulares y tablets

En un celular o una tablet todo se guarda en su navegador. Para llevarlo al PC:

1. En el celular: **Hacer una copia (archivo)**. Se baja un archivo `.json`.
2. Pásalo al PC (WhatsApp, correo, cable…).
3. En el PC, con la carpeta conectada: **Cargar una copia** y elige ese archivo.

Se junta con lo que ya hay en la carpeta: si un usuario está en los dos lados, queda la versión más nueva, y las
carreras no se repiten aunque cargues la misma copia dos veces.

## 3. Topes

Están en `config.js`:

| Ajuste | Valor | Qué hace |
|---|---|---|
| `limiteGB` | 2 | Tope de la carpeta. Al llegar, deja de guardar fotos y carreras hasta que se borre algo. En 2 GB caben unas 40 000 fotos. |
| `maxCarritos` | 40 | Carritos por usuario. |
| `maxCarrerasPorMes` | 2000 | Carreras guardadas por usuario cada mes. |

La barra de **Dónde se guarda**, al final de la página, muestra cuánto se ha usado.

## 4. Privacidad y cuidados

- Usa apodos, no el nombre completo de un niño, y fotos donde salga solo el carrito.
- Los datos no están en este repositorio, que es público: están en la carpeta del PC y en el navegador de cada aparato.
- La página no usa cookies de seguimiento ni carga nada de otros sitios.
- Los carritos traen piezas pequeñas: no son para menores de 3 años. El bisturí y la silicona caliente para armar las
  pistas los usa un adulto.

## 5. Probarla en el computador

```
python3 -m http.server 8000
```

y abre <http://localhost:8000/>. La carpeta del PC funciona igual desde ahí.

## 6. Opcional: OneDrive o SharePoint

La página también sabe guardar en una carpeta de OneDrive o SharePoint con una cuenta Microsoft, pero eso necesita
registrar la página en Microsoft Entra, y muchas universidades no lo permiten. Si algún día se puede:

1. En <https://entra.microsoft.com>: **Registros de aplicaciones › Nuevo registro**, solo cuentas de este directorio,
   URI de redirección de tipo **Aplicación de página única (SPA)** con la dirección de la página (con la barra final).
2. **Permisos de API › Microsoft Graph › Permisos delegados**: *Files.ReadWrite.All* (*User.Read* ya viene).
3. Copia el *Id. de aplicación (cliente)* y el *Id. de directorio (inquilino)* en `clienteId` e `inquilinoId` de
   `config.js`. Aparece **Iniciar sesión con Microsoft**, y la página busca la carpeta `simulador_HW_MT_LL` en el
   OneDrive de quien entra.

Mientras `clienteId` esté vacío, la página no muestra nada de Microsoft.

## Licencias

Diseño original para carritos Hot Wheels Monster Trucks 1:64 y parecidos; no es un producto de Mattel ni usa sus
logos o personajes. Incluye [three.js](https://threejs.org) (MIT, `vendor/three.LICENSE.txt`),
[MSAL.js](https://github.com/AzureAD/microsoft-authentication-library-for-js) 4.30.0 (MIT,
`vendor/msal-browser.LICENSE.txt`), que solo se carga si se configura Microsoft, y la fuente Lilita One (SIL Open Font
License, `vendor/OFL-LilitaOne.txt`).
