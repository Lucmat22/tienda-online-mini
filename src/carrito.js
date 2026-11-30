const IVA = 0.15;

function redondear(valor) {
  return Math.round(valor * 100) / 100;
}

function crearCarrito() {
  return { items: [] };
}

function agregarAlCarrito(carrito, producto, cantidad) {
  const cant = Number(cantidad) || 1;
  if (cant <= 0) throw new Error("La cantidad debe ser mayor a cero");
  const existente = carrito.items.find((i) => i.id === producto.id);
  if (existente) {
    existente.cantidad += cant;
  } else {
    carrito.items.push({ id: producto.id, nombre: producto.nombre, precio: producto.precio, cantidad: cant });
  }
  return carrito;
}

function quitarDelCarrito(carrito, id) {
  carrito.items = carrito.items.filter((i) => i.id !== Number(id));
  return carrito;
}

function calcularTotales(carrito) {
  const subtotal = redondear(carrito.items.reduce((suma, i) => suma + i.precio * i.cantidad, 0));
  const iva = redondear(subtotal * IVA);
  const total = redondear(subtotal + iva);
  return { subtotal, iva, total };
}

function validarStock(carrito, productos) {
  const errores = [];
  for (const item of carrito.items) {
    const producto = productos.find((p) => p.id === item.id);
    if (!producto) {
      errores.push("El producto " + item.id + " no existe");
    } else if (producto.stock < item.cantidad) {
      errores.push("Stock insuficiente para " + producto.nombre);
    }
  }
  return errores;
}

module.exports = { IVA, crearCarrito, agregarAlCarrito, quitarDelCarrito, calcularTotales, validarStock, redondear };
