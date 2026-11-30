/**
 * Nombres legibles de categorías y subcategorías.
 *
 * El CSV solo trae códigos (BEB, LAC-LEC…). Estos nombres se dedujeron de los productos
 * de cada grupo y se aplican en la carga inicial. Un código que no esté aquí usa el
 * propio código como nombre, así que una categoría nueva en el CSV no rompe la carga.
 */
export const CATEGORY_NAMES: Readonly<Record<string, string>> = {
  BEB: 'Bebidas',
  LAC: 'Lácteos',
  LIM: 'Limpieza',
  PAN: 'Panadería',
  SNK: 'Snacks',
};

export const SUB_CATEGORY_NAMES: Readonly<Record<string, string>> = {
  'BEB-AGU': 'Agua',
  'BEB-ENE': 'Energizantes e hidratantes',
  'BEB-GAS': 'Gaseosas',
  'BEB-JUG': 'Jugos y tés',
  'LAC-LEC': 'Leches',
  'LAC-QUE': 'Quesos',
  'LAC-YOG': 'Yogures',
  'LIM-DES': 'Desinfectantes',
  'LIM-DET': 'Detergentes y suavizantes',
  'LIM-PAP': 'Papel',
  'PAN-DUL': 'Pan dulce',
  'PAN-MOL': 'Pan de molde',
  'PAN-TOR': 'Tortillas y tostadas',
  'SNK-DUL': 'Dulces y chocolates',
  'SNK-GAL': 'Galletas y cereales',
  'SNK-NUE': 'Frutos secos y semillas',
  'SNK-PAP': 'Papas y frituras',
};
