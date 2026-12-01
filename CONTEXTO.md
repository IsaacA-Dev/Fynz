# Fynz — Contexto del producto y estado actual

> Actualizado: 19 de noviembre de 2026.
>
> Este documento describe la promesa de Fynz, las reglas financieras que no deben romperse y lo que la aplicación hace hoy. Es la referencia para producto, diseño e ingeniería antes de planear nuevas fases.

## 1. La idea

Las aplicaciones bancarias muestran cuánto dinero existe en una cuenta, pero no cuánto puede gastarse con tranquilidad. Tener $10,000 disponibles no significa que estén libres si en los próximos días deben pagarse la renta, los servicios o la tarjeta de crédito.

Fynz responde una pregunta concreta:

> **¿Cómo quedo después de pagar lo que ya debo?**

Su promesa:

> **Fynz no solo te dice cuánto tienes; te ayuda a saber cuánto puedes gastar hoy sin descuidar tus próximos pagos.**

## 2. Principios del producto

- **El crédito nunca se presenta como dinero disponible.** Se muestra como deuda y capacidad de compra, siempre separado de la liquidez.
- **El Disponible Real siempre tiene un horizonte.** La interfaz indica hasta qué fecha se está calculando.
- **Una operación se registra una sola vez.** Pagar una tarjeta no vuelve a contar como gasto.
- **Todo cambio importante es trazable.** Ajustes, pagos y transferencias conservan su registro.
- **La aplicación es conservadora, pero no engañosa.** No oculta compromisos ni descuenta obligaciones lejanas sin explicar el periodo.
- **Registrar información toma pocos segundos.**
- **La calma está por encima de la saturación.** El color, las animaciones y los mensajes ayudan a comprender.
- **Fynz orienta decisiones; no sustituye al banco.** El resultado es una estimación basada en los datos registrados.

## 3. Modelo financiero central

### 3.1 Conceptos

- **Dinero líquido:** saldo de las cuentas de efectivo y débito. Las tarjetas de crédito no forman parte de este valor.
- **Compromiso pendiente:** obligación registrada que todavía no se ha pagado, cancelado o sustituido.
- **Gasto:** consumo o adquisición. Una compra con tarjeta es un gasto aunque el efectivo todavía no haya salido.
- **Flujo de efectivo:** entrada o salida de dinero líquido. Pagar una tarjeta es una salida de efectivo, pero no un gasto nuevo si las compras ya se registraron.
- **Horizonte:** fecha límite hasta la cual se consideran los compromisos para calcular el Disponible Real.
- **Ciclo de tarjeta:** periodo entre dos fechas de corte. Las compras se agrupan por ciclo y el pago de cada ciclo tiene su propia fecha límite.

### 3.2 Fórmula

> **Disponible Real hasta una fecha = Dinero líquido actual − Compromisos pendientes que vencen hasta esa fecha**

La interfaz siempre acompaña la cifra con su periodo:

- Disponible durante los próximos 15 días.
- Disponible hasta el 30 de septiembre.
- Disponible hasta el próximo ingreso.

### 3.3 Horizonte

1. Si existe una próxima fecha de ingreso registrada, se usa como horizonte.
2. Si no existe, se usan los próximos 30 días.
3. El usuario puede elegir 7, 15 o 30 días, o una fecha concreta.
4. Los pagos atrasados siempre se incluyen, sin importar el horizonte.
5. Los compromisos posteriores al horizonte no se restan del Disponible Real, pero aparecen en **Presión futura**.
6. Un ingreso estimado no aumenta el dinero líquido hasta que se registra como recibido; su fecha solo delimita el periodo.

### 3.4 Reglas que no deben romperse

- Una transferencia entre cuentas líquidas propias no altera el Disponible Real.
- Un gasto de efectivo o débito reduce el dinero líquido y el Disponible Real.
- Una compra con crédito aumenta la deuda y el gasto, pero no reduce el dinero líquido de inmediato.
- El impacto de una compra con crédito depende del ciclo en el que cae y de la fecha de pago de ese ciclo.
- Pagar una tarjeta reduce el dinero líquido y la deuda; también reduce o liquida el compromiso del ciclo.
- Cuando un compromiso se paga, deja de restarse como pendiente.
- Los importes se guardan en centavos, nunca en decimales de punto flotante.
- Las fechas de corte y vencimiento son fechas de calendario y no deben desplazarse por zona horaria.
- Una cuenta con historial no se elimina físicamente: se archiva y conserva sus movimientos.

## 4. Lo que ya está construido

### 4.1 Cuentas

Fynz permite crear, editar y retirar cuentas de:

- **Efectivo.**
- **Débito.**
- **Crédito.**

Efectivo y débito representan dinero líquido. Las tarjetas se muestran aparte, con la etiqueta **Crédito** y la deuda en rojo. El crédito disponible se calcula como límite menos deuda y nunca se suma al dinero líquido.

Cada cuenta parte de un saldo o deuda inicial. Si después se corrige, Fynz registra un **Ajuste de saldo** trazable. Modificar el límite de crédito no genera movimientos.

Retirar una cuenta la archiva: desaparece de las operaciones diarias, pero su historial y el nombre original se conservan. El historial reciente del panel y la pantalla `/historial` siguen mostrando el nombre real de la cuenta archivada.

### 4.2 Movimientos y categorías

Se pueden registrar ingresos y gastos indicando:

- Monto.
- Cuenta.
- Nota opcional.
- Categoría opcional.

Los movimientos usan la fecha del día en que se registran. En efectivo o débito, un ingreso aumenta el saldo y un gasto lo reduce. En crédito, una compra aumenta la deuda sin tocar la liquidez.

Las categorías se pueden crear, renombrar y eliminar. Al eliminar una categoría, los movimientos que la usaban quedan sin categoría; no se borran. La aplicación muestra cuántos movimientos la utilizan antes de confirmar.

### 4.3 Transferencias

Fynz mueve dinero entre cuentas líquidas propias sin alterar el Disponible Real. Las tarjetas no participan como origen ni destino de una transferencia ordinaria: pagar una tarjeta es una operación distinta que reduce liquidez, deuda y compromiso.

### 4.4 Próximos pagos

La sección **Próximos pagos** reúne los compromisos pendientes:

- **Pagos únicos**, con fecha de vencimiento.
- **Pagos semanales**, con una fecha de primer vencimiento; el siguiente periodo suma 7 días.
- **Pagos quincenales**, con una fecha de primer vencimiento; el siguiente periodo suma 14 días.
- **Pagos mensuales**, con día de cobro recurrente.
- **Pagos domiciliados**, vinculados a una cuenta líquida.
- **Pagos de tarjeta**, generados por los ciclos de crédito.

Al liquidar un pago recurrente se genera el siguiente periodo: +7 días, +14 días o el mismo día del mes siguiente, según la frecuencia. El siguiente periodo conserva el **monto planificado original** del compromiso, aunque el pago liquidado haya sido distinto. El plan y cada instancia son entidades distintas: eliminar el plan no borra las instancias ya pagadas.

### Reservas semanales

Una forma recomendada de usar las frecuencias semanales es crear **reservas** para gastos controlados, por ejemplo comedor y transporte. Se crean como pagos semanales con vencimiento al cierre de la semana; el Disponible Real los resta desde que existen, aunque todavía no se hayan pagado.

Durante la semana no se registran individualmente los gastos planificados: solo los imprevistos. Si el gasto real difiere de la reserva, se ajusta el monto del compromiso o se usa **Poner al día**. Las reservas semanales son para efectivo o débito; cuando el gasto se hace con tarjeta, el ciclo de la tarjeta ya cubre ese compromiso.

Si un pago domiciliado no alcanza a cubrirse con el saldo de su cuenta, aparece una alerta con el faltante. Si la fecha ya pasó y sigue pendiente, se muestra en rojo como **Atrasado**.

Los pagos recurrentes contemplan meses cortos, cambios de monto, cambio de cuenta domiciliada, reprogramación de una instancia y prevención de periodos duplicados. También se puede **adelantar el siguiente periodo** sin liquidar el actual.

### 4.5 Tarjetas de crédito y ciclos

El modelo de tarjetas ya no es una estimación de un único pago: Fynz calcula ciclos reales.

Cada tarjeta guarda:

- Deuda inicial.
- Límite de crédito opcional.
- Día de corte.
- Día límite de pago.

Para cada ciclo, el sistema:

1. Genera las fechas de corte desde la creación de la tarjeta hasta hoy.
2. Asigna cada compra al primer corte posterior a su fecha.
3. Aplica los pagos al ciclo más antiguo con deuda, de forma acumulativa.
4. Calcula el objetivo del ciclo como compras menos pagos.
5. Permite sustituir el objetivo por un **monto manual** tomado del estado de cuenta y registrar un **mínimo del banco**.
6. Guarda un historial de ciclos (`ciclo_tarjeta`) con saldo, pagos, objetivo, mínimo y estado abierto/cerrado.
7. Genera un compromiso **“Pago estimado de la tarjeta … · Ciclo …”** cuando el corte ya ocurrió y queda deuda por pagar.

El compromiso se re-sincroniza después de cada compra, pago, edición de tarjeta o cambio de monto manual. Los pagos pueden ser totales o parciales: un pago parcial reduce el compromiso del ciclo y la deuda, sin crear un segundo gasto.

Si una compra ocurre después del corte, pertenece al siguiente ciclo y no aumenta el pago del ciclo ya cerrado. Los pagos atrasados de ciclos anteriores se siguen mostrando como compromisos vencidos.

### 4.6 Simulador de compras

El simulador está integrado en el formulario de gasto y compra. Antes de confirmar, responde:

> **Si compro esto, ¿cómo quedo después de mis pagos?**

El cálculo usa el monto, la cuenta y el horizonte actuales, con la fecha de hoy.

- **Efectivo o débito:** muestra el Disponible Real antes y después, indica si los pagos del horizonte siguen cubiertos y alerta si alguna cuenta domiciliada quedaría sin fondos.
- **Crédito:** muestra la deuda antes y después, el ciclo al que pertenece la compra, la fecha límite, el pago estimado del ciclo y el Disponible Real resultante. Si el pago queda fuera del horizonte, lo dice expresamente.

La simulación no registra nada hasta que la persona confirma la operación.

### 4.7 Historial

`/historial` permite consultar todos los movimientos con:

- Rango de fechas.
- Cuenta.
- Tipo: ingresos, egresos o todos.
- Operación: ingreso, gasto, compra, pago, pago de tarjeta, transferencia, ajuste o movimiento.
- Estado: todos o atrasados.
- Categoría.
- Búsqueda por descripción.
- Paginación.

Cada movimiento abre un detalle en panel lateral con su relación: cuenta de origen, pareja de una transferencia, pago liquidado, tarjeta, categoría y fecha. El historial conserva los nombres de cuentas archivadas.

### 4.8 Bento Grid fijo

El dashboard de escritorio usa un **Bento Grid fijo de 12 columnas** en `lg`/`xl`:

- **Fila 1:** Hero de Disponible Real (7 columnas) + Próximos pagos (5 columnas).
- **Fila 2:** Cuentas (5 columnas) + Historial reciente (7 columnas).
- **Fila 3:** franja de widgets activos, distribuida según cuántos haya.

El Hero integra el Disponible Real, el horizonte, el resumen de dinero líquido y pagos del horizonte, las acciones rápidas (Gasto, Ingreso, Transferir), el acceso a **Poner al día**, las alertas y la presión futura.

No existe modo edición, arrastre, presets, ni controles de columnas o filas. La única personalización del panel es elegir qué widgets se muestran.

En móvil se usa el mismo Bento apilado en una columna. Se conservan las pestañas **Inicio**, **Pagos** e **Historial** y la navegación inferior fija. El botón **Widgets** está disponible tanto en escritorio como en móvil.

#### Checklist semanal

Cuando hay pagos semanales pendientes que vencen en los próximos dos días (incluidos los vencidos), aparece un **Checklist semanal** por encima del Hero, tanto en escritorio como en el Inicio móvil.

- Cada fila tiene un checkbox para liquidar el **monto completo** en un toque, la descripción, el monto, la fecha y la cuenta.
- Se usa la cuenta domiciliada si es válida; si no, se preselecciona la primera cuenta líquida activa. El selector compacto aparece solo cuando hay más de una cuenta líquida.
- El lápiz abre el formulario de edición del pago.
- Los semanales dentro de la ventana se ocultan de **Próximos pagos** y de la pestaña **Pagos** móvil para no duplicarlos; los semanales a más de dos días siguen visibles en Próximos pagos.
- Si Próximos pagos queda vacío porque todo está en el checklist, se muestra un aviso; en móvil incluye un acceso a Inicio.
- Al liquidar se genera el siguiente periodo **+7 días**. Ese compromiso sigue contando en el Disponible Real y aparece en Próximos pagos cuando se aleja de la ventana.
- Si no hay cuentas líquidas, el checkbox se deshabilita y se ofrece crear una cuenta.

### 4.9 Widgets

El catálogo actual incluye:

- **Saldo por cuenta:** barras de saldos líquidos y deuda de tarjeta.
- **Flujo del mes:** ingresos contra gastos por mes.
- **Carga de pagos:** acumulación de compromisos pendientes en el tiempo.
- **Gastos por categoría:** distribución del gasto por categoría.
- **Distribución de saldos:** proporción del dinero líquido por cuenta.
- **Promedio diario de gasto:** gasto medio y días cubiertos.

Cada widget se muestra **una sola vez** y usa su configuración por defecto; ya no hay filtros configurables por widget.

El diálogo **Widgets del tablero** lista el catálogo con un `Switch` por widget y un botón **Guardar cambios**. La selección se guarda en `configuracion.widgets` con la forma `{ "activos": ["flujo-mensual", ...] }`, sin crear columnas nuevas ni romper filas existentes.

La franja de widgets usa 1 columna para 1 widget, 2 para 2, 3 para 3, 2 para 4 y 3 para 5 o 6. Si no hay widgets activos, la franja no ocupa espacio.

### 4.10 Identidad visual devsign y modo Noche

La interfaz usa el sistema **devsign**: componentes y primitivas compartidas, tokens semánticos de color, tipografía, radios, sombras y movimiento. Los pares principales de color buscan contraste AA y el rojo se reserva para deuda, atraso, insuficiencia o acciones destructivas.

Existen dos temas intercambiables:

- **Fynz:** claro, cálido y tranquilo.
- **Noche:** oscuro, con superficies profundas y acentos azules.

El tema se elige desde la cabecera, se guarda en el dispositivo y se aplica antes de pintar para evitar destellos. Las animaciones explican cambios de estado y respetan `prefers-reduced-motion`.

### 4.11 Sesión y comunicación

El acceso es con correo y contraseña. Incluye:

- Registro de cuenta.
- Inicio y cierre de sesión con confirmación.
- Recuperación de contraseña por correo y pantalla de enlace inválido.
- Mensajes de éxito, advertencia y error sin exponer detalles técnicos.

Si Supabase ya crea la sesión al registrarse, Fynz entra directamente al panel. Si la confirmación por correo está activa, muestra el aviso para revisar el buzón.

### 4.12 Modo demo

`/demo` es una versión pública e interactiva de Fynz pensada para mostrar el producto sin crear una cuenta. No requiere sesión, no consulta Supabase y vive enteramente en memoria en el navegador.

- Reutiliza el mismo Bento Grid, Hero de Disponible Real, Checklist semanal, Próximos pagos, Cuentas, Historial reciente, widgets y Simulador de compras de la app.
- Usa las mismas funciones puras del dominio para saldos, horizontes, alertas de domiciliados, Disponible Real, presión futura, ciclos de tarjeta y simulador.
- La semilla es determinista y relativa a la fecha local: cuentas de efectivo, débito y crédito; reservas semanales; pagos mensuales, quincenales y de tarjeta; una alerta de saldo insuficiente; pagos posteriores al horizonte y tres meses de historial.
- El visitante puede cambiar el horizonte, registrar gastos, ingresos y transferencias, usar el simulador, liquidar pagos, administrar cuentas y categorías, poner al día, activar widgets y cambiar el tema.
- Un banner superior indica que los datos son ficticios y ofrece **Reiniciar demo** y **Crear cuenta**. El reinicio vuelve a sembrar el escenario con la fecha actual.
- La pestaña Historial de la navegación móvil y el enlace **Ver todo** del escritorio muestran el historial en memoria; no redirigen a `/historial`.
- La fecha inicial se calcula en el servidor y se corrige en el navegador si la zona horaria local está en otro día, sin provocar desajustes de hidratación.

### 4.13 Poner al día

Cuando pasan días sin registrar movimientos, los saldos de Fynz dejan de reflejar la realidad. **Poner al día** permite reconciliar todo en un solo lugar sin borrar el historial.

El panel lista las cuentas activas con su saldo o deuda actual y un campo para escribir el valor real de hoy. Antes de confirmar muestra la diferencia de cada cuenta. También reúne los pagos vencidos pendientes: si ya se pagaron, se marcan y se elige la cuenta de origen.

Al confirmar, Fynz:

1. Liquida los pagos vencidos seleccionados.
2. Ajusta cada cuenta al saldo o deuda real escrita, registrando un **Ajuste de saldo** trazable.
3. Marca la configuración como actualizada hoy.
4. Re-sincroniza los ciclos de las tarjetas afectadas.

El orden evita dobles conteos: el saldo escrito es el que queda después de los pagos. La función está disponible en el hero y en la cabecera de Cuentas. No modifica el saldo inicial, no borra movimientos y no archiva cuentas.

## 5. Calidad y QA

### 5.1 Pruebas automatizadas

`bun test` cubre **226 pruebas en 21 archivos**, entre ellas:

- Disponible Real y horizontes.
- Transferencias y conservación de liquidez.
- Pagos únicos, recurrentes y atrasados.
- Ciclos de tarjeta: compras antes y después del corte, pagos totales y parciales, monto manual y mínimo.
- Simulador de compras.
- Categorías, historial y filtros.
- Puesta al día: diferencias, validaciones y selección de pagos vencidos.
- Frecuencias de pago: semanal +7, quincenal +14, mensual y único.
- Checklist semanal: ventana de 2 días, cuenta sugerida, exclusión de Próximos y coherencia del Disponible.
- Formato de dinero en centavos y fechas de calendario.
- Widgets activos, distribución de la franja y compatibilidad de shapes.
- Errores, logs y recuperación.
- Demo: semilla relativa a la fecha, fechas de calendario, motor en memoria, coherencia de Disponible Real, alertas y presión futura, y reinicio del escenario.

Los gates del proyecto son:

```bash
bunx tsc --noEmit
bun run lint
bun test
bun run build
```

### 5.2 QA end-to-end

El recorrido E2E completo quedó **superado** con datos sintéticos en Supabase, en tema Fynz y Noche, escritorio y móvil de 390 px. Se corrigieron y volvieron a probar los hallazgos:

- **P0:** sincronización de compromisos de tarjeta y abono desde la UI.
- **P1:** cierre del Sheet padre por un diálogo anidado y scroll horizontal en escritorio.
- **P2:** nombre de cuentas archivadas en el historial reciente, densidad móvil y mensaje de registro con sesión automática.
- **P3:** altura automática del hero y semántica del estado inicial.

- **Frecuencias:** se validaron altas, liquidación y adelanto semanal/quincenal, la conservación del monto planificado en el siguiente periodo y la conciliación de un pago semanal vencido con **Poner al día**.
- **Bento Grid:** se validó el backfill de widgets legados, el grid fijo 7/5 y 5/7, las distribuciones de 0/1/2/3/4/6 widgets, el diálogo de switches, la persistencia al recargar y las vistas desktop/móvil en Fynz y Noche.
- **Checklist semanal:** se validó la ventana de 2 días, el pago en un toque, la exclusión de Próximos pagos, el selector con dos cuentas líquidas, el lápiz de edición, el siguiente +7 y los avisos de lista vacía en desktop y móvil.

El flujo probado incluye registro, login, recuperación, cuentas de los tres métodos, pagos únicos, semanales (+7), quincenales (+14), mensuales, domiciliados y de tarjeta, adelanto de periodo, horizontes, simulador, gastos, ingresos, transferencias, abono a tarjeta, puesta al día de saldos y pagos vencidos, Bento Grid y selección de widgets, checklist semanal, historial con filtros y detalle, archivado de cuentas, temas y navegación móvil.

## 6. Seguridad e integridad

- Cada tabla financiera tiene **Row Level Security** por usuario.
- Las operaciones críticas pasan por funciones `security definer` que validan `auth.uid()`.
- Los movimientos usan **idempotencia** para evitar duplicados por reintentos o doble toque.
- Los importes se guardan en **centavos**.
- Las fechas de negocio se tratan como fechas de calendario.
- Los errores que ve el usuario son genéricos; el detalle técnico queda del lado del servidor sin exponer montos, notas ni datos sensibles en la interfaz.
- El historial conserva cuentas archivadas y relaciones entre operaciones.

Antes de producción todavía deben formalizarse respaldos, exportación/eliminación de datos, monitoreo y una revisión de seguridad independiente.

## 7. Límites actuales y fuera del MVP

Fynz no incluye todavía:

- Sincronización automática con bancos.
- Intereses, comisiones, reembolsos o contracargos.
- Compras a meses o mensualidades.
- Múltiples monedas o conversiones.
- Presupuestos compartidos o cuentas familiares.
- Adelantos de efectivo desde tarjetas.
- Puntos, cashback o recompensas.
- Analítica externa con datos financieros.

El registro de movimientos usa la fecha del día. La edición retroactiva de la fecha de un movimiento no forma parte del alcance actual.

## 8. Un día con Fynz

1. La persona abre Fynz y ve su Disponible Real con el horizonte utilizado.
2. Revisa los compromisos incluidos y, si existe, la presión futura.
3. Registra ingresos y gastos conforme ocurren.
4. Antes de una compra importante, usa el simulador para comparar efectivo, débito o crédito.
5. Si una cuenta no alcanza para un cobro domiciliado, Fynz indica cuánto falta.
6. Al cubrir una obligación, la liquida desde la cuenta de origen; si es un pago mensual, se genera el siguiente periodo.
7. Si pasaron días sin usar Fynz, abre **Poner al día**, escribe los saldos reales y marca los pagos vencidos que ya cubrió.
8. Cuando cierra un ciclo de tarjeta, aparece el pago estimado y puede ajustarse al monto del estado de cuenta.
9. Consulta el historial para entender cualquier cambio y conserva la trazabilidad aunque archive una cuenta.

## 9. Criterio para considerar Fynz listo para producción

- El Disponible Real siempre explica su horizonte.
- Las tarjetas asignan compras y pagos a sus ciclos correctamente.
- Ninguna operación se contabiliza dos veces.
- Los saldos resisten reintentos y operaciones simultáneas.
- El historial permite rastrear cada cambio y sus relaciones.
- Todos los recursos están protegidos por usuario y validados en el servidor.
- Existen recuperación, respaldo, exportación y eliminación segura de datos.
- Las reglas críticas están cubiertas por pruebas automatizadas y QA end-to-end.
- La interfaz comunica cuándo los datos pueden estar desactualizados.

## 10. La promesa

Fynz debe seguir creciendo alrededor de una sola idea:

> **Ayudarte a saber cuánto puedes gastar hoy sin descuidar lo que tendrás que pagar después.**
