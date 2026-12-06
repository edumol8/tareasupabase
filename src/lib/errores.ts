// Traduce los errores de Supabase a mensajes claros para el usuario.

type ErrorConCodigo = { code?: string; message?: string; status?: number };

function comoError(err: unknown): ErrorConCodigo {
	if (err && typeof err === 'object') return err as ErrorConCodigo;
	return { message: String(err) };
}

function esErrorDeRed(e: ErrorConCodigo) {
	return /failed to fetch|network|load failed/i.test(e.message ?? '');
}

export function mensajeErrorAuth(err: unknown): string {
	const e = comoError(err);
	if (esErrorDeRed(e)) return 'No se pudo conectar con el servidor. Revisa tu conexión a internet.';

	switch (e.code) {
		case 'invalid_credentials':
			return 'Correo o contraseña incorrectos.';
		case 'email_not_confirmed':
			return 'Tu correo aún no está confirmado. Revisa tu bandeja de entrada.';
		case 'user_already_exists':
		case 'email_exists':
			return 'Ya existe una cuenta con este correo. Inicia sesión.';
		case 'weak_password':
			return 'La contraseña es muy débil. Usa al menos 6 caracteres.';
		case 'email_address_invalid':
			return 'El correo electrónico no es válido.';
		case 'over_email_send_rate_limit':
		case 'over_request_rate_limit':
			return 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.';
		case 'signup_disabled':
			return 'El registro de nuevos usuarios está deshabilitado.';
	}
	return e.message || 'Ocurrió un error inesperado. Intenta de nuevo.';
}

export function mensajeErrorBD(err: unknown): string {
	const e = comoError(err);
	if (esErrorDeRed(e)) return 'No se pudo conectar con el servidor. Revisa tu conexión a internet.';

	switch (e.code) {
		case '42501':
			return 'No tienes permiso para registrar este producto. Inicia sesión de nuevo.';
		case '23514':
			return 'Alguno de los valores no cumple las reglas de la base de datos.';
		case '23502':
			return 'Faltan datos obligatorios del producto.';
		case '23503':
			return 'El usuario autenticado no es válido. Inicia sesión de nuevo.';
		case '42P01':
			return 'La tabla de productos no existe en la base de datos.';
	}
	return e.message || 'No se pudo guardar el producto. Intenta de nuevo.';
}
