// Estado reactivo compartido de la sesión ($state) y avisos entre páginas.
import type { Session } from '@supabase/supabase-js';
import supabase from './supabase';

export type TipoAviso = 'success' | 'danger' | 'warning' | 'info';
export type Aviso = { texto: string; tipo: TipoAviso };

export const auth = $state<{ session: Session | null; cargando: boolean }>({
	session: null,
	cargando: true
});

// Mensaje que sobrevive a un cambio de página (por ejemplo, "Sesión iniciada").
export const aviso = $state<Aviso>({ texto: '', tipo: 'info' });

export function mostrarAviso(texto: string, tipo: TipoAviso) {
	aviso.texto = texto;
	aviso.tipo = tipo;
}

// Devuelve el aviso pendiente (si hay) y lo borra para que se muestre una sola vez.
export function tomarAviso(): Aviso | null {
	if (!aviso.texto) return null;
	const pendiente = { texto: aviso.texto, tipo: aviso.tipo };
	aviso.texto = '';
	return pendiente;
}

let iniciado = false;

// Escucha los cambios de sesión de Supabase (incluye la sesión inicial guardada).
export function iniciarAuth() {
	if (iniciado) return;
	iniciado = true;

	supabase.auth.onAuthStateChange((_evento, session) => {
		auth.session = session;
		auth.cargando = false;
	});
}
