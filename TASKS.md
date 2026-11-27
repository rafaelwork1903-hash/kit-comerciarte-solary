# TASKS — ComerciArte SolarKit

> Tareas pendientes para resolver de una en una, cada una en su propia rama `feat/<descripcion-corta>` creada desde `main` actualizado, siguiendo `AGENTS.md` (leer también `MEMORY.md` al inicio de cada sesión).

---

## Tarea: Accesorios en pedidos de tipo kit (✅ Completada en `feat/kit-accessories-rules`)

### Objetivo
Permitir que los pedidos de tipo kit incluyan accesorios correspondientes según el tipo de kit seleccionado.

### Requisitos funcionales
1. **Reglas definibles por el admin (según wataje del inversor y cantidad de paneles)**:
   - Debe existir funcionalidad en el panel admin para definir qué accesorios y componentes complementarios corresponden según las características técnicas del kit armado:
     - **Potencia/wataje del inversor** (ej. rangos en W/kW: un breaker o cableado no es del mismo amperaje para un inversor de `4 kW` que para uno de `12 kW`).
     - **Cantidad de paneles solares** (ej. rangos de unidades: las bases/estructuras no son las mismas para `2` paneles que para `4` o más).
   - Cada regla debe permitir asociar los productos/accesorios correspondientes (con su cantidad aplicable), ser administrable (**crear / editar / activar-desactivar / eliminar**) y persistirse en Convex.
2. **Flujo secuencial del cliente (`Accesorios → Montaje → Garantía`)**:
   - Cuando el cliente arma un kit (`panel` + `inversor` + `batería`), el sistema evalúa las reglas activas según el wataje del inversor y la cantidad de paneles seleccionados para proponer los accesorios y componentes complementarios correspondientes.
   - Si el cliente elige **agregar los accesorios y componentes complementarios** a su kit, entonces se habilita seleccionar **montaje (7%)** y, únicamente después de marcar montaje, **garantía (5%)**, de forma sucesiva y condicionada a esa elección.
3. **Restricciones**:
   - Si el cliente **no** elige agregar los accesorios correspondientes, **no** debe ofrecérsele ni aplicarse la selección de montaje ni de garantía en ese flujo (ni en la UI/cálculo offline ni en el backend).
   - *Aclaración de transición:* aún no hay pedidos en producción, por lo que se desactiva el comportamiento anterior que ofrecía montaje directo a todos los kits sin accesorios; dejar esa condición previa **comentada en el código** como referencia y activar la nueva regla dependiente de agregar accesorios.
4. El pedido confirmado debe reflejar todos los ítems seleccionados (kit + accesorios + montaje + garantía) y llegar al panel del vendedor (y vista de detalle/factura) con esa información.

### Notas de implementación
- Implementar siguiendo las reglas y estructuras ya usadas en el proyecto (schemas de Convex, fuente única de cálculo en `convex/lib/pricing.ts`, capa aislada `src/lib/data/`, soporte offline-first con caché/cola local, componentes con tokens de `DESIGN.md` y skill `impeccable`, y estado con `zustand` en `kitStore` si aplica).
- La autorización admin para gestionar las reglas debe verificarse en el backend Convex (`requireAdmin`), no solo en la UI, y el backend de pedidos debe validar también la condición `accesorios -> montaje -> garantía`.
- No correr migraciones ni deploys; solo commit+push en rama `feat/` según `AGENTS.md`.

---
