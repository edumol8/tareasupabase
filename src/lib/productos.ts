// Tipos, categorías y validaciones del formulario de productos.

export const CATEGORIAS = [
	'Electrónica',
	'Computación',
	'Hogar',
	'Ropa y accesorios',
	'Alimentos y bebidas',
	'Deportes',
	'Juguetes',
	'Libros',
	'Otros'
] as const;

export type Producto = {
	id: string;
	name: string;
	description: string;
	price: number;
	stock: number;
	category: string;
	user_id: string;
	created_at: string;
};

export type FormularioProducto = {
	name: string;
	description: string;
	price: number | null | undefined;
	stock: number | null | undefined;
	category: string;
};

export type ErroresProducto = Partial<Record<keyof FormularioProducto, string>>;

export function formularioVacio(): FormularioProducto {
	return { name: '', description: '', price: null, stock: null, category: '' };
}

function estaVacio(valor: number | null | undefined): valor is null | undefined {
	return valor === null || valor === undefined || Number.isNaN(valor);
}

export function validarProducto(p: FormularioProducto): ErroresProducto {
	const errores: ErroresProducto = {};

	const nombre = p.name.trim();
	if (!nombre) errores.name = 'El nombre es obligatorio.';
	else if (nombre.length > 120) errores.name = 'El nombre no puede superar 120 caracteres.';

	const descripcion = p.description.trim();
	if (!descripcion) errores.description = 'La descripción es obligatoria.';
	else if (descripcion.length > 1000)
		errores.description = 'La descripción no puede superar 1000 caracteres.';

	if (estaVacio(p.price)) errores.price = 'El precio es obligatorio.';
	else if (p.price <= 0) errores.price = 'El precio debe ser mayor que cero.';
	else if (Number(p.price.toFixed(2)) !== p.price)
		errores.price = 'El precio admite como máximo 2 decimales.';

	if (estaVacio(p.stock)) errores.stock = 'El stock es obligatorio.';
	else if (!Number.isInteger(p.stock)) errores.stock = 'El stock debe ser un número entero.';
	else if (p.stock < 0) errores.stock = 'El stock no puede ser negativo.';

	if (!p.category) errores.category = 'Selecciona una categoría.';
	else if (!(CATEGORIAS as readonly string[]).includes(p.category))
		errores.category = 'La categoría seleccionada no es válida.';

	return errores;
}
