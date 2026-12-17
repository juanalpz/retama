## Antes de empezar

Con Docker abierto, desde la carpeta del repositorio:

```bash
docker compose up --build -d
docker compose exec api npm run seed:prod
```

El seed vacía la base y la carga de cero, así que se puede correr todas las veces que haga falta. Si algo sale mal en medio de la demo, se vuelve a correr y se sigue.

Conviene tener dos ventanas: una normal para el interesado y otra de incógnito para el vendedor.

| Quién | Dato |
| --- | --- |
| Vendedor | `juan@inmobiliaria.com` / `123456` |
| Teléfono que ya tiene 5 alertas | `2254 55-1005` |

| Alerta que deja el seed | Código | Qué busca |
| --- | --- | --- |
| Lucía, activa y con novedades | [7c1e94d2a6b05f38e1d47a9c](http://localhost:8080/alertas/7c1e94d2a6b05f38e1d47a9c) | Cualquier propiedad en venta en dólares |
| Tomás, pausada | [3f77daf85b677eff2c06dc4e](http://localhost:8080/alertas/3f77daf85b677eff2c06dc4e) | Casa en venta en Ostende, hasta USD 150.000 |
| Elena, vencida | [20f596e49ec28538b9239c99](http://localhost:8080/alertas/20f596e49ec28538b9239c99) | Departamento en alquiler en Centro o Golf |

Las propiedades que se tocan son de Juan y están en la primera página de Mis propiedades:

| Propiedad | Cómo arranca |
| --- | --- |
| Casa con galería en Ostende | Borrador, USD 110.000 |
| Casa con altillo y deck | Publicada, USD 158.000 |
| Casa a cinco cuadras del mar | Publicada, USD 140.000 |
| Depto 3 ambientes reciclado | Publicada, con subas y bajas de precio |

## 1. Guardar una búsqueda (5 minutos)

Como interesado, sin iniciar sesión.

1. En el inicio elegir Comprar, tipo Casa, zona `Ostende` y precio hasta `150000`. Quedan 3 propiedades.
2. Tocar **Guardar esta búsqueda**. La ventana ya trae esos filtros y dice "Hoy hay 3 propiedades que coinciden".
3. Tocar **Cambiar criterios** y probar: si se suma la zona Valeria del Mar pasan a ser 4. Si se saca esa zona y se marca Pileta, queda 1. Dejarlo como al principio, en 3.
4. Tocar **Guardar búsqueda** sin completar nada. Marca el nombre y el teléfono, y no manda el pedido.
5. Completar con nombre `Camila` y teléfono `(2254) 55-1005`. El servidor lo rechaza porque ese teléfono ya tiene 5 búsquedas, aunque esté escrito de otra forma. El error aparece arriba y lo escrito no se pierde.
6. Cambiar el teléfono por `2254 55-2000` y guardar. Aparecen el código y el link.
7. Copiar el link y abrirlo en otra pestaña. La alerta está activa y dice "Todavía no hay novedades para esta búsqueda". Dejar esa pestaña abierta: la vamos a llamar la alerta de Camila.

Para mostrar los dos extremos de la previsualización: Alquilar y Departamento, sin zona ni precio, da 23. Comprar, Terreno y 3 ambientes da 0, y se puede guardar igual.

## 2. Publicar una propiedad que coincide (4 minutos)

Como vendedor, en la ventana de incógnito.

1. Entrar como Juan e ir a **Mis propiedades**. Las publicadas dicen cuántas búsquedas guardadas coinciden. Es solo el número: el vendedor no ve quién busca.
2. Buscar "Casa con galería en Ostende", que está en borrador, y tocar **Publicar**. Ahora dice "2 búsquedas guardadas coinciden": la de Camila y la de Lucía. La de Tomás también buscaría esta casa, pero está pausada y no cuenta.
3. Ir a **Actividad**. Arriba de todo está "Tu propiedad "Casa con galería en Ostende" le llegó a 2 búsquedas guardadas".
4. Volver a la alerta de Camila y recargar. Hay 1 sin ver y la casa aparece en Nuevas publicaciones.

## 3. Bajar un precio (5 minutos)

1. Como Juan, editar "Casa con altillo y deck" y pasar el precio de 158000 a `145000`. Antes estaba fuera del rango de Camila y con la baja entra.
2. Editar "Casa a cinco cuadras del mar" y pasar de 140000 a `126000`. Esta ya estaba en el rango.
3. En la alerta de Camila, recargar y abrir **Bajas de precio**. Están las dos, con el precio anterior tachado, el nuevo y el porcentaje: 8,2 % y 10 % menos.
4. En **Actividad** de Juan hay un aviso por cada baja.
5. En el inicio, las dos tarjetas tienen la etiqueta "Bajó de precio".
6. Abrir [Depto 3 ambientes reciclado](http://localhost:8080/propiedades/14) y bajar hasta **Historial de precios**. Se ven dos subas y dos bajas.

## 4. Lo que no genera novedades (4 minutos)

1. Subir un precio: editar "Casa con altillo y deck" de 145000 a `149000`. En la alerta de Camila no aparece nada nuevo, pero el cambio sí queda en el historial de la propiedad.
2. Republicar: en "Casa con galería en Ostende" tocar **Pausar** y después **Republicar**. La novedad de Camila no se repite. Si se recarga la alerta mientras la casa está pausada, se la ve atenuada y con "Ya no disponible".
3. Alerta pausada: abrir la de Tomás. Busca lo mismo que Camila, pero no recibió ni la publicación ni las bajas. Solo tiene las novedades de antes de la pausa.

## 5. Vida de una alerta (5 minutos)

1. En la alerta de Tomás tocar **Reactivar**. Queda activa y sigue sin recibir lo que pasó mientras estaba en pausa.
2. Como Juan, bajar "Casa a cinco cuadras del mar" de 126000 a `120000`. Al recargar la alerta de Tomás, esta baja sí está.
3. Abrir la alerta de Elena. Está vencida porque pasaron más de 90 días sin que la abriera. Se reactiva con el mismo botón.
4. Abrir la alerta de Lucía. Tiene novedades vistas y sin ver, más de una página y una casa de madera que se reservó y figura como "Ya no disponible". Marcar una como vista, después **Marcar todo como visto**, y el contador queda en "Estás al día".
5. En la alerta de Camila, tocar **Editar criterios**, sumar Valeria del Mar y guardar. Los criterios de arriba cambian y las novedades que ya tenía siguen ahí.
6. Tocar **Eliminar**. Pide confirmación y vuelve al inicio. Si se abre de nuevo el link, dice "No encontramos esa alerta".

## 6. Validaciones y permisos (3 minutos)

En [`request.http`](request.http) están los casos que la pantalla no deja probar. Se abre con la extensión REST Client de VS Code y se van mandando en orden. Cada uno dice qué tiene que responder:

- Del 1 al 8, validaciones: búsqueda sin criterios, precio sin moneda, rango al revés, más de 5 zonas, zona que no existe, sexta alerta del mismo teléfono y cambios de estado que no corresponden.
- Del 9 al 15, permisos: códigos que no existen, novedades de otra alerta, historial de un borrador y cambio de precio sin sesión o en una propiedad de otra inmobiliaria.

## 7. Dos ediciones de precio a la vez (2 minutos)

Desde la raíz del repositorio:

```bash
node backend/scripts/edicion-simultanea.mjs
```

Sin Docker hay que agregarle la dirección de la API: `node backend/scripts/edicion-simultanea.mjs http://localhost:3000/api`.

El script manda dos precios distintos al mismo tiempo para el "Depto 3 ambientes reciclado" y muestra el historial. El segundo cambio arranca en el precio que dejó el primero, y el precio final es el del último cambio. Da igual cuál de los dos entra antes. Con el pedido 16 de `request.http` se ve lo mismo en la API.