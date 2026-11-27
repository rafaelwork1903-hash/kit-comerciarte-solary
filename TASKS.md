# TASKS — ComerciArte SolarKit

> Tareas pendientes para resolver de una en una, cada una en su propia rama `feat/<descripcion-corta>` creada desde `main` actualizado, siguiendo `AGENTS.md` (leer también `MEMORY.md` al inicio de cada sesión).

---

## Tarea: Accesorios en pedidos de tipo kit

### Objetivo
Permitir que los pedidos de tipo kit incluyan accesorios correspondientes según el tipo de kit seleccionado.

### Requisitos funcionales
1. **Reglas definibles por el admin**: debe existir funcionalidad en el panel admin para definir qué accesorios (y componentes complementarios) corresponden a cada tipo de kit. Las reglas deben ser administrables (crear/editar/desactivar) y persistirse en Convex.
2. **Flujo del cliente**: si el cliente elige agregar accesorios y componentes complementarios a su kit, entonces puede seleccionar **montaje** y después **garantía**, de forma sucesiva y condicionada a esa elección.
3. **Restricciones**: si el cliente no elige agregar accesorios, no debe ofrecérsele la selección de montaje ni garantía en ese flujo.
4. El pedido confirmado debe reflejar todos los ítems seleccionados (kit + accesorios + montaje + garantía) y llegar al panel del vendedor con esa información.

### Notas de implementación
- Implementar siguiendo las reglas y estructuras ya usadas en el proyecto (schemas de Convex, capa src/lib/data/, componentes y patrón de estado con zustand si aplica).
- La autorización admin para gestionar las reglas debe verificarse en el backend Convex, no solo en la UI.
- No correr migraciones ni deploys; solo commit+push en rama feat/ según AGENTS.md.

---
