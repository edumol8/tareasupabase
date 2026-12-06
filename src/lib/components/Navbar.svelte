<script lang="ts">
	import { goto } from '$app/navigation';
	import supabase from '#lib/supabase.ts';
	import { auth, mostrarAviso } from '#lib/auth.svelte.ts';

	let menuAbierto = $state(false);
	let cerrando = $state(false);
	let error = $state('');

	async function cerrarSesion() {
		cerrando = true;
		error = '';
		try {
			const { error: errorSalida } = await supabase.auth.signOut();
			if (errorSalida) throw errorSalida;
			mostrarAviso('Cerraste sesión correctamente.', 'success');
			await goto('/');
		} catch (err) {
			error = 'No se pudo cerrar la sesión. Intenta de nuevo.';
			console.error(err);
		} finally {
			cerrando = false;
		}
	}
</script>

<nav class="navbar navbar-expand-md navbar-dark bg-dark shadow-sm">
	<div class="container">
		<a class="navbar-brand fw-bold" href="/productos">📦 Product Manager</a>

		<button
			class="navbar-toggler"
			type="button"
			aria-controls="menuPrincipal"
			aria-expanded={menuAbierto}
			aria-label="Abrir menú"
			onclick={() => (menuAbierto = !menuAbierto)}
		>
			<span class="navbar-toggler-icon"></span>
		</button>

		<div class="collapse navbar-collapse" class:show={menuAbierto} id="menuPrincipal">
			<div class="ms-auto d-flex flex-column flex-md-row align-items-md-center gap-2 py-2 py-md-0">
				{#if auth.session}
					<span class="navbar-text small text-light-emphasis">
						{auth.session.user.email}
					</span>
				{/if}
				<button
					type="button"
					class="btn btn-outline-light btn-sm"
					onclick={cerrarSesion}
					disabled={cerrando}
				>
					{cerrando ? 'Cerrando...' : 'Cerrar sesión'}
				</button>
			</div>
		</div>
	</div>
</nav>

{#if error}
	<div class="alert alert-danger rounded-0 mb-0 py-2 small text-center" role="alert">{error}</div>
{/if}
