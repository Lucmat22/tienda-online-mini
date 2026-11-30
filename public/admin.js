const clave = () => document.getElementById("clave").value;
const mensaje = document.getElementById("mensaje");
async function cargar() {
  const respuesta = await fetch("/api/admin/productos", { headers: { "x-admin-key": clave() } });
  if (!respuesta.ok) { mensaje.textContent = "Clave no valida"; return; }
  const productos = await respuesta.json();
  document.getElementById("lista").innerHTML = productos.map((p) => "<li>" + p.id + " - " + p.nombre + " - $" + p.precio + " - stock " + p.stock + ' <button data-borrar="' + p.id + '">Borrar</button></li>').join("");
  document.querySelectorAll("[data-borrar]").forEach((boton) => boton.addEventListener("click", async () => {
    await fetch("/api/admin/productos/" + boton.dataset.borrar, { method: "DELETE", headers: { "x-admin-key": clave() } });
    cargar();
  }));
}
document.getElementById("cargar").addEventListener("click", cargar);
document.getElementById("crear").addEventListener("click", async () => {
  const cuerpo = {
    nombre: document.getElementById("nombre").value,
    categoria: document.getElementById("categoria").value,
    precio: Number(document.getElementById("precio").value),
    stock: Number(document.getElementById("stock").value),
    descripcion: document.getElementById("descripcion").value
  };
  const respuesta = await fetch("/api/admin/productos", { method: "POST", headers: { "Content-Type": "application/json", "x-admin-key": clave() }, body: JSON.stringify(cuerpo) });
  mensaje.textContent = respuesta.ok ? "Producto creado" : "No se pudo crear";
  if (respuesta.ok) cargar();
});
