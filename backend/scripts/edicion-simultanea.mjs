/**
 * manda dos ediciones de precio a la vez sobre la misma propiedad y muestra como quedo el historial
 * se usa en la demo porque desde la pantalla no se pueden mandar juntas
 *
 * recibe la url de la api como argumento opcional
 */

const base = process.argv[2] ?? "http://localhost:8080/api";
const PROPIEDAD = 14;

/**
 * llama a la api y corta el script si responde con error
 *
 * @param path ruta del pedido
 * @param method metodo http
 * @param body cuerpo del pedido y es opcional
 * @param token token del vendedor y es opcional
 * @returns la respuesta ya leida
 */
const pedir = async (path, method = "GET", body, token) => {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`${method} ${path} respondió ${response.status}: ${data.error}`);
  return data;
};

const { token } = await pedir("/auth/login", "POST", { email: "juan@inmobiliaria.com", password: "123456" });
const { precio } = await pedir(`/properties/${PROPIEDAD}`);
const nuevos = [precio - 2000, precio - 5000];

console.log(`Precio inicial: ${precio}`);
console.log(`Se mandan juntas dos ediciones: ${nuevos.join(" y ")}`);
await Promise.all(nuevos.map((nuevo) => pedir(`/vendedor/propiedades/${PROPIEDAD}`, "PUT", { precio: nuevo }, token)));

const { precio: final } = await pedir(`/properties/${PROPIEDAD}`);
const [segundo, primero] = await pedir(`/properties/${PROPIEDAD}/historial-precios`);

console.log(`Primer cambio:  ${primero.precioAnterior} -> ${primero.precioNuevo}`);
console.log(`Segundo cambio: ${segundo.precioAnterior} -> ${segundo.precioNuevo}`);
console.log(`Precio final:   ${final}`);

const encadenado = primero.precioAnterior === precio && segundo.precioAnterior === primero.precioNuevo && final === segundo.precioNuevo;
console.log(encadenado ? "El historial quedó encadenado" : "El historial NO quedó encadenado");
process.exitCode = encadenado ? 0 : 1;
