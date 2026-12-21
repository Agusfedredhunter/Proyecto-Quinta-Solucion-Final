(function () {
  'use strict';

  function leerCookie(nombre) {
    var prefijo = nombre + '=';
    var cookie = document.cookie.split(';').map(function (valor) { return valor.trim(); })
      .find(function (valor) { return valor.indexOf(prefijo) === 0; });
    return cookie ? decodeURIComponent(cookie.slice(prefijo.length)) : '';
  }

  function consultar(operacion, variables) {
    return fetch('/graphql', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: operacion, variables: variables || {} }),
    }).then(function (respuesta) {
      return respuesta.json().catch(function () { return {}; }).then(function (cuerpo) {
        var errores = Array.isArray(cuerpo.errors) ? cuerpo.errors : [];
        return {
          ok: respuesta.ok && errores.length === 0,
          status: respuesta.status,
          data: cuerpo.data === undefined ? {} : cuerpo.data,
          errors: errores,
          error: errores.length ? errores[0].message : '',
        };
      });
    }).catch(function () {
      return { ok: false, status: 0, data: {}, errors: [], error: 'Error de conexión con el servidor.' };
    });
  }

  function subirImagen(nombre, contenidoBase64) {
    var token = leerCookie('csrf');
    if (!token) return Promise.resolve({ ok: false, data: {}, error: 'No se pudo validar la solicitud.' });
    return fetch('/api/admin/imagenes', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
      body: JSON.stringify({ nombre: nombre, contenidoBase64: contenidoBase64 }),
    }).then(function (respuesta) {
      return respuesta.json().catch(function () { return {}; }).then(function (cuerpo) {
        return { ok: respuesta.ok, data: cuerpo, error: cuerpo.error || '' };
      });
    }).catch(function () {
      return { ok: false, data: {}, error: 'No se pudo subir el archivo.' };
    });
  }

  window.OrigenGraphQL = Object.freeze({ consultar: consultar, subirImagen: subirImagen });
})();
