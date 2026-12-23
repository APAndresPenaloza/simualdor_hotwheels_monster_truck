// Ajustes del simulador. Cambia solo lo que está entre comillas o los números.
window.HWMT_CONFIG = {
  // La cuenta Microsoft de la universidad. Se sacan del registro de la app en Microsoft Entra (los pasos están en
  // el README): «Id. de aplicación (cliente)» e «Id. de directorio (inquilino)». Mientras clienteId esté vacío, todo
  // se guarda solo en el navegador de cada equipo.
  clienteId: "",
  inquilinoId: "",

  // La carpeta donde se guardan los usuarios, sus carritos, fotos y carreras. Se busca con este nombre en el
  // OneDrive de quien inicia sesión. Si está en el OneDrive de otra persona, en la página se pega su enlace
  // (queda guardado solo en ese navegador, nunca en este repositorio).
  carpeta: "simulador_HW_MT_LL",

  // Tope de espacio de la carpeta, en gigabytes. Al llegar, deja de subir fotos y carreras hasta que se borre algo.
  // Una foto pesa unos 50 KB y una carrera menos de 1 KB: en 2 GB caben unas 40 000 fotos.
  limiteGB: 2,

  // Topes por usuario
  maxCarritos: 40,
  maxCarrerasPorMes: 2000,
};
