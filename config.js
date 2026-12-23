// Ajustes del simulador. Cambia solo lo que está entre comillas o los números.
window.HWMT_CONFIG = {
  // La carpeta donde se guardan los usuarios, sus carritos, fotos y carreras. En el PC se elige con «Guardar en una
  // carpeta del PC» (por ejemplo D:\simulador_HW_MT_LL); si eligen otra carpeta, se crea una con este nombre adentro.
  carpeta: "simulador_HW_MT_LL",

  // Tope de espacio de la carpeta, en gigabytes. Al llegar, deja de guardar fotos y carreras hasta que se borre algo.
  // Una foto pesa unos 50 KB y una carrera menos de 1 KB: en 2 GB caben unas 40 000 fotos.
  limiteGB: 2,

  // Topes por usuario
  maxCarritos: 40,
  maxCarrerasPorMes: 2000,

  // Opcional: guardar en OneDrive o SharePoint con una cuenta Microsoft (pasos en el README). Vacíos, no se usa.
  clienteId: "",
  inquilinoId: "",
};
