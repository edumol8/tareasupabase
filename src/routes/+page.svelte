<script lang="ts">
	import { goto } from '$app/navigation';
	import supabase from '#lib/supabase.ts';
	import { auth, mostrarAviso, tomarAviso, type Aviso } from '#lib/auth.svelte.ts';
	import { mensajeErrorAuth } from '#lib/errores.ts';

	type Modo = 'login' | 'registro';
	type Errores = { email?: string; password?: string; confirmar?: string };

	const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

	let modo = $state<Modo>('login');
	let email = $state('');
	let password = $state('');
	let confirmar = $state('');
	let mostrarPassword = $state(false);
	let cargando = $state(false);
	let errores = $state<Errores>({});
	// Aviso que dejó otra página (por ejemplo, "Cerraste sesión").
	let mensaje = $state<Aviso | null>(tomarAviso());

	// Si ya hay una sesión activa al entrar, se pasa directo al formulario de productos.
	// (Mientras se envía el formulario, la navegación la hace el propio envío.)
	$effect(() => {
		if (!auth.cargando && auth.session && !cargando) goto('/productos');
	});

	function cambiarModo(nuevo: Modo) {
		modo = nuevo;
		errores = {};
		mensaje = null;
		password = '';
		confirmar = '';
	}

	function validar(): boolean {
		const e: Errores = {};
		if (!email.trim()) e.email = 'El correo es obligatorio.';
		else if (!REGEX_CORREO.test(email.trim())) e.email = 'Escribe un correo válido.';

		if (!password) e.password = 'La contraseña es obligatoria.';
		else if (modo === 'registro' && password.length < 6)
			e.password = 'La contraseña debe tener al menos 6 caracteres.';

		if (modo === 'registro') {
			if (!confirmar) e.confirmar = 'Confirma tu contraseña.';
			else if (confirmar !== password) e.confirmar = 'Las contraseñas no coinciden.';
		}

		errores = e;
		return Object.keys(e).length === 0;
	}

	async function iniciarSesion() {
		const { data, error } = await supabase.auth.signInWithPassword({
			email: email.trim(),
			password
		});
		if (error) throw error;

		mostrarAviso(`¡Bienvenido! Sesión iniciada como ${data.user.email}.`, 'success');
		await goto('/productos');
	}

	async function registrarse() {
		const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
		if (error) throw error;

		// Con confirmación de correo activa, Supabase no marca error si el correo ya existe:
		// devuelve un usuario sin identidades.
		if (data.user && data.user.identities?.length === 0) {
			mensaje = { texto: 'Ya existe una cuenta con este correo. Inicia sesión.', tipo: 'warning' };
			return;
		}

		if (data.session) {
			mostrarAviso('¡Cuenta creada con éxito! Ya iniciaste sesión.', 'success');
			await goto('/productos');
			return;
		}

		// La cuenta requiere confirmar el correo antes de iniciar sesión.
		const correo = email.trim();
		cambiarModo('login');
		email = correo;
		mensaje = {
			texto: `¡Cuenta creada con éxito! Enviamos un enlace de confirmación a ${correo}. Confírmalo y luego inicia sesión.`,
			tipo: 'success'
		};
	}

	async function enviar(event: SubmitEvent) {
		event.preventDefault();
		mensaje = null;
		if (!validar()) return;

		cargando = true;
		try {
			if (modo === 'login') await iniciarSesion();
			else await registrarse();
		} catch (err) {
			mensaje = { texto: mensajeErrorAuth(err), tipo: 'danger' };
		} finally {
			cargando = false;
		}
	}
</script>

<svelte:head>
	<title>{modo === 'login' ? 'Iniciar sesión' : 'Crear cuenta'} · Product Manager</title>
</svelte:head>

<main class="auth-bg d-flex align-items-center justify-content-center min-vh-100 p-3">
	<div class="card auth-card border-0 shadow-lg">
		<div class="card-body p-4 p-sm-5">
			<div class="text-center mb-4">
				<div class="logo mx-auto mb-3" aria-hidden="true">📦</div>
				<h1 class="h3 fw-bold mb-1">Product Manager</h1>
				<p class="text-body-secondary mb-0">
					{modo === 'login' ? 'Inicia sesión para registrar productos' : 'Crea tu cuenta para empezar'}
				</p>
			</div>

			<ul class="nav nav-pills nav-fill mb-4 p-1 bg-body-tertiary rounded-3">
				<li class="nav-item">
					<button
						type="button"
						class="nav-link w-100"
						class:active={modo === 'login'}
						onclick={() => cambiarModo('login')}
					>
						Iniciar sesión
					</button>
				</li>
				<li class="nav-item">
					<button
						type="button"
						class="nav-link w-100"
						class:active={modo === 'registro'}
						onclick={() => cambiarModo('registro')}
					>
						Crear cuenta
					</button>
				</li>
			</ul>

			{#if mensaje}
				<div class="alert alert-{mensaje.tipo} alert-dismissible py-2 small" role="alert">
					{mensaje.texto}
					<button
						type="button"
						class="btn-close btn-sm py-2"
						aria-label="Cerrar"
						onclick={() => (mensaje = null)}
					></button>
				</div>
			{/if}

			<form onsubmit={enviar} novalidate>
				<div class="mb-3">
					<label for="email" class="form-label fw-semibold">Correo electrónico</label>
					<input
						id="email"
						type="email"
						class="form-control"
						class:is-invalid={errores.email}
						placeholder="tucorreo@ejemplo.com"
						autocomplete="email"
						bind:value={email}
					/>
					{#if errores.email}<div class="invalid-feedback">{errores.email}</div>{/if}
				</div>

				<div class="mb-3">
					<label for="password" class="form-label fw-semibold">Contraseña</label>
					<div class="input-group has-validation">
						<input
							id="password"
							type={mostrarPassword ? 'text' : 'password'}
							class="form-control"
							class:is-invalid={errores.password}
							placeholder={modo === 'registro' ? 'Mínimo 6 caracteres' : '••••••••'}
							autocomplete={modo === 'login' ? 'current-password' : 'new-password'}
							bind:value={password}
						/>
						<button
							type="button"
							class="btn btn-outline-secondary"
							onclick={() => (mostrarPassword = !mostrarPassword)}
						>
							{mostrarPassword ? 'Ocultar' : 'Ver'}
						</button>
						{#if errores.password}<div class="invalid-feedback">{errores.password}</div>{/if}
					</div>
				</div>

				{#if modo === 'registro'}
					<div class="mb-3">
						<label for="confirmar" class="form-label fw-semibold">Confirmar contraseña</label>
						<input
							id="confirmar"
							type={mostrarPassword ? 'text' : 'password'}
							class="form-control"
							class:is-invalid={errores.confirmar}
							placeholder="Repite la contraseña"
							autocomplete="new-password"
							bind:value={confirmar}
						/>
						{#if errores.confirmar}<div class="invalid-feedback">{errores.confirmar}</div>{/if}
					</div>
				{/if}

				<div class="d-grid mt-4">
					<button type="submit" class="btn btn-primary btn-lg fw-semibold" disabled={cargando}>
						{#if cargando}
							<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
							{modo === 'login' ? 'Iniciando sesión...' : 'Creando cuenta...'}
						{:else}
							{modo === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
						{/if}
					</button>
				</div>
			</form>
		</div>
	</div>
</main>

<style>
	.auth-bg {
		background: linear-gradient(135deg, #1e293b 0%, #3730a3 55%, #0d6efd 100%);
	}

	.auth-card {
		width: 100%;
		max-width: 440px;
		border-radius: 1rem;
	}

	.logo {
		width: 64px;
		height: 64px;
		border-radius: 1rem;
		background: #e7f0ff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 2rem;
	}
</style>
