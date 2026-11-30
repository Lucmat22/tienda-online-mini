const catalogo = document.getElementById("catalogo");
const listaCarrito = document.getElementById("carrito");
const totales = document.getElementById("totales");
async function cargarProductos() {
  const q = document.getElementById("busqueda").value;
  const categoria = document.getElementById("categoria").value;
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (categoria) params.set("categoria", categoria);
  const respuesta = await fetch("/api/productos?" + params.toString());
  const productos = await respuesta.json();
  catalogo.innerHTML = productos.map((p) => '<article class="tarjeta"><h3>' + p.nombre + '</h3><p>' + p.descripcion + '</p><p><strong>$' + p.precio.toFixed(2) + '</strong></p><p>Stock: ' + p.stock + '</p><button data-id="' + p.id + '">Agregar</button></article>').join("");
  catalogo.querySelectorAll("button").forEach((boton) => boton.addEventListener("click", () => agregar(Number(boton.dataset.id))));
}
async function mostrarCarrito() {
  const respuesta = await fetch("/api/carrito");
  const datos = await respuesta.json();
  listaCarrito.innerHTML = datos.items.map((i) => "<li>" + i.nombre + " x " + i.cantidad + " - $" + (i.precio * i.cantidad).toFixed(2) + ' <button data-quitar="' + i.id + '">Quitar</button></li>').join("") || "<li>Carrito vacio</li>";
  totales.textContent = "Subtotal $" + datos.totales.subtotal.toFixed(2) + " | IVA 15% $" + datos.totales.iva.toFixed(2) + " | Total $" + datos.totales.total.toFixed(2);
  listaCarrito.querySelectorAll("[data-quitar]").forEach((boton) => boton.addEventListener("click", async () => {
    await fetch("/api/carrito/" + boton.dataset.quitar, { method: "DELETE" });
    mostrarCarrito(); cargarProductos();
  }));
}
async function agregar(id) {
  await fetch("/api/carrito/agregar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, cantidad: 1 }) });
  mostrarCarrito();
}
document.getElementById("busqueda").addEventListener("input", cargarProductos);
document.getElementById("categoria").addEventListener("change", cargarProductos);
document.getElementById("vaciar").addEventListener("click", async () => { await fetch("/api/carrito/vaciar", { method: "POST" }); mostrarCarrito(); });
document.getElementById("confirmar").addEventListener("click", async () => {
  const cliente = {
    nombre: document.getElementById("nombre-cliente").value,
    email: document.getElementById("email-cliente").value,
    direccion: document.getElementById("direccion-cliente").value,
    telefono: document.getElementById("telefono-cliente").value
  };
  const respuesta = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cliente }) });
  const datos = await respuesta.json();
  document.getElementById("resultado").textContent = respuesta.ok ? "Pedido confirmado. Total $" + datos.total.toFixed(2) : "Revisa los datos: " + (datos.errores || [datos.error]).join(", ");
  if (respuesta.ok) { mostrarCarrito(); cargarProductos(); }
});
cargarProductos();
mostrarCarrito();
