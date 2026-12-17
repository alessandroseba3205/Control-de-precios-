/* DATOS DE DEMOSTRACIÓN (ficticios, precios en soles).
   Producto: [categoría, nombre, descripción, palabras clave, "Presentación:precio|..."]
   Los códigos (P001) y SKU (P001-1) se generan solos según el orden. */
window.SEED = {
  categories: ['Limpieza', 'Abarrotes', 'Bebidas', 'Cuidado personal'],
  products: [
    [0,'Detergente en polvo','Para ropa blanca y de color','lavado ropa','500 g:6.50|1 kg:11.90|5 kg:52.00'],
    [0,'Lavavajilla líquido','Corta la grasa','platos cocina','500 ml:5.20|1 L:9.40'],
    [0,'Lejía tradicional','Desinfectante multiuso','cloro','1 L:3.50|4 L:11.00'],
    [0,'Limpiador de pisos','Aroma lavanda','trapear','900 ml:6.80|4 L:22.50'],
    [0,'Esponja doble uso','Fibra y espuma','cocina','Unidad:1.50'],
    [1,'Arroz extra','Grano largo','grano','750 g:3.80|5 kg:22.90'],
    [1,'Azúcar rubia','Azúcar de caña','endulzante','1 kg:4.20|5 kg:19.50'],
    [1,'Aceite vegetal','Para freír y cocinar','cocina','500 ml:5.60|1 L:9.80|5 L:45.00'],
    [1,'Fideo tallarín','Pasta de trigo','pasta','500 g:3.20|1 kg:5.90'],
    [1,'Avena en hojuelas','Desayuno','cereal','300 g:2.90'],
    [1,'Sal de mesa','Sal yodada','condimento','1 kg:1.80'],
    [2,'Agua sin gas','Agua de mesa','hidratación','625 ml:1.50|2.5 L:3.50|7 L:8.00'],
    [2,'Néctar de durazno','Bebida de fruta','jugo','300 ml:1.80|1 L:4.50'],
    [2,'Gaseosa cola','Bebida gasificada','refresco','500 ml:2.50|1.5 L:5.50|3 L:9.50'],
    [2,'Infusión de manzanilla','Filtrantes','té','Caja x25:3.90'],
    [3,'Champú familiar','Todo tipo de cabello','shampoo','400 ml:11.50|1 L:23.90'],
    [3,'Jabón de tocador','Con glicerina','baño','Unidad:2.20|Pack x3:5.90'],
    [3,'Pasta dental','Con flúor','dientes','75 ml:4.30|150 ml:7.60'],
    [3,'Papel higiénico','Doble hoja','baño','Pack x4:5.50|Pack x12:15.90'],
    [3,'Desodorante en barra','Protección diaria','axilas','50 g:9.90']
  ],
  // Historial inicial: [SKU, precio anterior, fecha]. El precio nuevo es el vigente.
  history: [
    ['P001-2',10.90,'2026-11-03T09:15:00'],['P006-2',21.50,'2026-11-10T11:40:00'],
    ['P008-2',10.50,'2026-11-18T16:05:00'],['P012-1',1.30,'2026-11-24T08:30:00'],
    ['P014-2',5.00,'2026-12-01T10:20:00'],['P016-1',10.90,'2026-12-05T15:45:00'],
    ['P007-1',4.50,'2026-12-09T12:10:00'],['P019-2',14.90,'2026-12-14T17:25:00']
  ],
  users: [['Ana Torres','trabajador'],['Luis Rojas','admin'],['Carla Díaz','super']]
};
