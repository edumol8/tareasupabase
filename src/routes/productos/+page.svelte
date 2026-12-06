<script lang="ts">
	import { goto } from '$app/navigation';
	import Navbar from '#lib/components/Navbar.svelte';
	import supabase from '#lib/supabase.ts';
	import { auth, tomarAviso, type Aviso } from '#lib/auth.svelte.ts';
	import { mensajeErrorBD } from '#lib/errores.ts';
	import {
		CATEGORIAS,
		formularioVacio,
		validarProducto,
		type ErroresProducto,
		type Producto
	} from '#lib/productos.ts';

	let form = $state(formularioVacio());
	// Las validaciones se muestran después del primer intento de envío y se
	// actualizan en vivo mientras el usuario corrige los campos.
	let intentoEnvio = $state(false);
	let errores: ErroresProducto = $derived(intentoEnvio ? validarProducto(form) : {});

	let guardando = $state(false);
	let mensaje = $state<Aviso | null>(tomarAviso());

	let productos = $state<Producto[]>([]);
	let cargandoLista = $state(true);
	let errorLista = $state('');

	const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
	const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

	// Ruta protegida: sin sesión se regresa al inicio de sesión.
	$effect(() => {
		if (!auth.cargando && !auth.session) goto('/');
	});

	// Carga la lista cuando hay sesión (RLS solo devuelve los productos del usuario).
	$effect(() => {
		if (auth.session) cargarProductos();
	});

	async function cargarProductos() {
		cargandoLista = true;
		errorLista = '';
		try {
			const { data, error } = await supabase
				.from('products')
				.select('*')
				.order('created_at', { ascending: false });
			if (error) throw error;
			productos = data ?? [];
		} catch (err) {
			errorLista = mensajeErrorBD(err);
		} finally {
			cargandoLista = false;
		}
	}

	function limpiarFormulario() {
		form = formularioVacio();
		intentoEnvio = false;
	}

	async function guardarProducto(event: SubmitEvent) {
		event.preventDefault();
		mensaje = null;
		intentoEnvio = true;

		// 1. Validar antes de enviar
		if (Object.keys(validarProducto(form)).length > 0) {
			mensaje = { texto: 'Revisa los campos marcados en rojo.', tipo: 'warning' };
			return;
		}

		guardando = true;
		try {
			// 2. Obtener el usuario autenticado desde Supabase (no desde el formulario)
			const {
				data: { user },
				error: errorUsuario
			} = await supabase.auth.getUser();
			if (errorUsuario || !user) {
				mensaje = { texto: 'Tu sesión expiró. Inicia sesión de nuevo.', tipo: 'danger' };
				return;
			}

			// 3. Insertar el producto asociado al usuario
			const { data, error } = await supabase
				.from('products')
				.insert({
					name: form.name.trim(),
					description: form.description.trim(),
					price: form.price,
					stock: form.stock,
					category: form.category,
					user_id: user.id
				})
				.select()
				.single();
			if (error) throw error;

			// 4. Confirmar y limpiar el formulario
			productos = [data as Producto, ...productos];
			mensaje = { texto: `Producto "${data.name}" registrado correctamente.`, tipo: 'success' };
			limpiarFormulario();
		} catch (err) {
			mensaje = { texto: mensajeErrorBD(err), tipo: 'danger' };
		} finally {
			guardando = false;
		}
	}
</script>

<svelte:head>
	<title>Productos · Product Manager</title>
</svelte:head>

{#if auth.cargando || !auth.session}
	<div class="d-flex justify-content-center align-items-center min-vh-100">
		<div class="spinner-border text-primary" role="status">
			<span class="visually-hidden">Verificando sesión...</span>
		</div>
	</div>
{:else}
	<Navbar />

	<main class="container py-4 py-lg-5">
		<div class="row g-4">
			<!-- Formulario de registro -->
			<div class="col-12 col-lg-5">
				<div class="card border-0 shadow-sm">
					<div class="card-body p-4">
						<h1 class="h4 fw-bold mb-1">Registrar producto</h1>
						<p class="text-body-secondary small mb-4">
							Todos los campos son obligatorios.
						</p>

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

						<form onsubmit={guardarProducto} novalidate>
							<div class="mb-3">
								<label for="name" class="form-label fw-semibold">Nombre</label>
								<input
									id="name"
									type="text"
									class="form-control"
									class:is-invalid={errores.name}
									placeholder="Ej. Teclado mecánico"
									maxlength="120"
									bind:value={form.name}
								/>
								{#if errores.name}<div class="invalid-feedback">{errores.name}</div>{/if}
							</div>

							<div class="mb-3">
								<label for="description" class="form-label fw-semibold">Descripción</label>
								<textarea
									id="description"
									class="form-control"
									class:is-invalid={errores.description}
									rows="3"
									placeholder="Describe brevemente el producto"
									maxlength="1000"
									bind:value={form.description}
								></textarea>
								{#if errores.description}
									<div class="invalid-feedback">{errores.description}</div>
								{/if}
							</div>

							<div class="row g-3 mb-3">
								<div class="col-sm-6">
									<label for="price" class="form-label fw-semibold">Precio</label>
									<div class="input-group has-validation">
										<span class="input-group-text">$</span>
										<input
											id="price"
											type="number"
											class="form-control"
											class:is-invalid={errores.price}
											placeholder="0.00"
											min="0.01"
											step="0.01"
											inputmode="decimal"
											bind:value={form.price}
										/>
										{#if errores.price}<div class="invalid-feedback">{errores.price}</div>{/if}
									</div>
								</div>

								<div class="col-sm-6">
									<label for="stock" class="form-label fw-semibold">Stock</label>
									<input
										id="stock"
										type="number"
										class="form-control"
										class:is-invalid={errores.stock}
										placeholder="0"
										min="0"
										step="1"
										inputmode="numeric"
										bind:value={form.stock}
									/>
									{#if errores.stock}<div class="invalid-feedback">{errores.stock}</div>{/if}
								</div>
							</div>

							<div class="mb-4">
								<label for="category" class="form-label fw-semibold">Categoría</label>
								<select
									id="category"
									class="form-select"
									class:is-invalid={errores.category}
									bind:value={form.category}
								>
									<option value="" disabled>Selecciona una categoría</option>
									{#each CATEGORIAS as categoria (categoria)}
										<option value={categoria}>{categoria}</option>
									{/each}
								</select>
								{#if errores.category}<div class="invalid-feedback">{errores.category}</div>{/if}
							</div>

							<div class="d-flex flex-column flex-sm-row justify-content-end gap-2">
								<button
									type="button"
									class="btn btn-outline-secondary"
									onclick={limpiarFormulario}
									disabled={guardando}
								>
									Limpiar
								</button>
								<button type="submit" class="btn btn-primary fw-semibold" disabled={guardando}>
									{#if guardando}
										<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
										Guardando...
									{:else}
										Guardar producto
									{/if}
								</button>
							</div>
						</form>
					</div>
				</div>
			</div>

			<!-- Productos del usuario -->
			<div class="col-12 col-lg-7">
				<div class="card border-0 shadow-sm">
					<div class="card-body p-4">
						<div class="d-flex justify-content-between align-items-center mb-3">
							<h2 class="h5 fw-bold mb-0">Mis productos</h2>
							<span class="badge text-bg-primary rounded-pill">{productos.length}</span>
						</div>

						{#if cargandoLista}
							<div class="text-center py-5">
								<div class="spinner-border spinner-border-sm text-primary" role="status"></div>
								<span class="ms-2 text-body-secondary small">Cargando productos...</span>
							</div>
						{:else if errorLista}
							<div class="alert alert-danger small d-flex justify-content-between align-items-center">
								<span>{errorLista}</span>
								<button type="button" class="btn btn-sm btn-outline-danger" onclick={cargarProductos}>
									Reintentar
								</button>
							</div>
						{:else if productos.length === 0}
							<div class="text-center text-body-secondary py-5">
								<div class="fs-1" aria-hidden="true">🗃️</div>
								<p class="mb-0">Aún no has registrado productos.</p>
								<p class="small">Usa el formulario para agregar el primero.</p>
							</div>
						{:else}
							<div class="table-responsive">
								<table class="table table-hover align-middle mb-0">
									<thead class="table-light">
										<tr>
											<th scope="col">Producto</th>
											<th scope="col">Categoría</th>
											<th scope="col" class="text-end">Precio</th>
											<th scope="col" class="text-end">Stock</th>
										</tr>
									</thead>
									<tbody>
										{#each productos as producto (producto.id)}
											<tr>
												<td>
													<div class="fw-semibold">{producto.name}</div>
													<div class="small text-body-secondary descripcion">
														{producto.description}
													</div>
													<div class="small text-body-tertiary">
														{fecha.format(new Date(producto.created_at))}
													</div>
												</td>
												<td><span class="badge text-bg-light border">{producto.category}</span></td>
												<td class="text-end text-nowrap">{moneda.format(producto.price)}</td>
												<td class="text-end">
													<span class:text-danger={producto.stock === 0}>{producto.stock}</span>
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</main>
{/if}

<style>
	.descripcion {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		max-width: 28rem;
	}
</style>
