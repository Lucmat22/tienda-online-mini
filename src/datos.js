const fs = require("node:fs");
const path = require("node:path");

const RUTA_SEMILLA = path.join(__dirname, "..", "data", "semilla.json");

function leerSemilla() {
  return JSON.parse(fs.readFileSync(RUTA_SEMILLA, "utf8"));
}

function guardarSeguro(ruta, datos) {
  const temporal = ruta + ".tmp";
  fs.mkdirSync(path.dirname(ruta), { recursive: true });
  fs.writeFileSync(temporal, JSON.stringify(datos, null, 2), "utf8");
  fs.renameSync(temporal, ruta);
}

function crearTiendaDatos(rutaProductos, rutaPedidos) {
  let productos;
  if (fs.existsSync(rutaProductos)) {
    productos = JSON.parse(fs.readFileSync(rutaProductos, "utf8"));
  } else {
    productos = leerSemilla();
    guardarSeguro(rutaProductos, productos);
  }
  let pedidos = [];
  if (fs.existsSync(rutaPedidos)) {
    pedidos = JSON.parse(fs.readFileSync(rutaPedidos, "utf8"));
  }
  return {
    listarProductos() {
      return productos.map((p) => ({ ...p }));
    },
    buscarProducto(id) {
      const encontrado = productos.find((p) => p.id === Number(id));
      return encontrado ? { ...encontrado } : null;
    },
    crearProducto(datos) {
      const nuevoId = productos.length ? Math.max(...productos.map((p) => p.id)) + 1 : 1;
      const producto = { id: nuevoId, ...datos };
      productos.push(producto);
      guardarSeguro(rutaProductos, productos);
      return { ...producto };
    },
    actualizarProducto(id, datos) {
      const indice = productos.findIndex((p) => p.id === Number(id));
      if (indice === -1) return null;
      productos[indice] = { ...productos[indice], ...datos, id: productos[indice].id };
      guardarSeguro(rutaProductos, productos);
      return { ...productos[indice] };
    },
    eliminarProducto(id) {
      const indice = productos.findIndex((p) => p.id === Number(id));
      if (indice === -1) return false;
      productos.splice(indice, 1);
      guardarSeguro(rutaProductos, productos);
      return true;
    },
    descontarStock(id, cantidad) {
      const producto = productos.find((p) => p.id === Number(id));
      if (!producto || producto.stock < cantidad) return false;
      producto.stock -= cantidad;
      guardarSeguro(rutaProductos, productos);
      return true;
    },
    guardarPedido(pedido) {
      pedidos.push(pedido);
      guardarSeguro(rutaPedidos, pedidos);
      return pedido;
    },
    listarPedidos() {
      return pedidos.map((p) => ({ ...p }));
    }
  };
}

module.exports = { crearTiendaDatos, leerSemilla, guardarSeguro };
