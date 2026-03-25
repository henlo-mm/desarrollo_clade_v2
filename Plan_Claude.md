  ---
  Plan Spec-Driven: 3 Features (Se uso superpowers, creo)

  SPEC — Contratos de API

  Feature 1: Dashboard de Métricas

  GET /api/projects/:id/metrics
  → {
      totalTasks, completedTasks, progressPercent,
      tasksByStatus: { backlog, en_progreso, testing, terminada },
      estimatedHours: { total, completed }
    }

  Feature 2: Historial de Actividad

  New table: activity_logs
    id, task_id (FK→tasks), event_type ENUM(creacion|cambio_estado|edicion),
    description TEXT, created_at (sin updated_at)

  GET /api/projects/:id/activity
  → [{ id, taskId, taskTitle, eventType, description, createdAt }]
    (orden DESC por created_at)

  Feature 3: Exportar Proyecto

  GET /api/projects/:id/export
  → { project, tags, tasks[{ ...task, tags, subtasks[{ ...subtask, children }] }] }

  ---
  DESIGN — Archivos por Feature

  Feature 1: Dashboard

  ┌───────────┬─────────────────────────────────────────────────────────────────┐
  │  Acción   │                             Archivo                             │
  ├───────────┼─────────────────────────────────────────────────────────────────┤
  │ CREAR     │ backend/src/controllers/metricsController.js                    │
  ├───────────┼─────────────────────────────────────────────────────────────────┤
  │ CREAR     │ frontend/src/api/metrics.js                                     │
  ├───────────┼─────────────────────────────────────────────────────────────────┤
  │ CREAR     │ frontend/src/pages/DashboardPage.jsx                            │
  ├───────────┼─────────────────────────────────────────────────────────────────┤
  │ MODIFICAR │ backend/src/routes/projects.js (+1 línea)                       │
  ├───────────┼─────────────────────────────────────────────────────────────────┤
  │ MODIFICAR │ frontend/src/App.jsx (+1 route)                                 │
  ├───────────┼─────────────────────────────────────────────────────────────────┤
  │ MODIFICAR │ frontend/src/pages/ProjectDetailPage.jsx (+1 botón "Dashboard") │
  └───────────┴─────────────────────────────────────────────────────────────────┘

  Feature 2: Historial

  ┌───────────┬───────────────────────────────────────────────────────────────────┐
  │  Acción   │                              Archivo                              │
  ├───────────┼───────────────────────────────────────────────────────────────────┤
  │ CREAR     │ backend/src/models/ActivityLog.js                                 │
  ├───────────┼───────────────────────────────────────────────────────────────────┤
  │ CREAR     │ backend/src/controllers/activityController.js                     │
  ├───────────┼───────────────────────────────────────────────────────────────────┤
  │ CREAR     │ frontend/src/api/activity.js                                      │
  ├───────────┼───────────────────────────────────────────────────────────────────┤
  │ MODIFICAR │ backend/src/models/index.js (+asociaciones)                       │
  ├───────────┼───────────────────────────────────────────────────────────────────┤
  │ MODIFICAR │ backend/src/controllers/taskController.js (+log en create/update) │
  ├───────────┼───────────────────────────────────────────────────────────────────┤
  │ MODIFICAR │ backend/src/routes/projects.js (+1 línea)                         │
  ├───────────┼───────────────────────────────────────────────────────────────────┤
  │ MODIFICAR │ frontend/src/pages/ProjectDetailPage.jsx (+Panel historial)       │
  └───────────┴───────────────────────────────────────────────────────────────────┘

  Feature 3: Exportar

  ┌───────────┬──────────────────────────────────────────────────────────────────┐
  │  Acción   │                             Archivo                              │
  ├───────────┼──────────────────────────────────────────────────────────────────┤
  │ CREAR     │ backend/src/controllers/exportController.js                      │
  ├───────────┼──────────────────────────────────────────────────────────────────┤
  │ CREAR     │ frontend/src/api/export.js                                       │
  ├───────────┼──────────────────────────────────────────────────────────────────┤
  │ MODIFICAR │ backend/src/routes/projects.js (+1 línea)                        │
  ├───────────┼──────────────────────────────────────────────────────────────────┤
  │ MODIFICAR │ frontend/src/pages/ProjectDetailPage.jsx (+SplitButton exportar) │
  └───────────┴──────────────────────────────────────────────────────────────────┘

  ---
  IMPLEMENTATION PLAN — Orden de ejecución

  Fase 1: Base de datos (modelo nuevo)

  1. CREAR backend/src/models/ActivityLog.js — model con timestamps: true, updatedAt: false
  2. MODIFICAR backend/src/models/index.js — importar y registrar asociaciones de ActivityLog

  Fase 2: Controllers backend

  3. CREAR backend/src/controllers/metricsController.js — agrega métricas desde Task.findAll + aggregación JS
  4. CREAR backend/src/controllers/activityController.js — consulta logs por task_id IN [taskIds del proyecto]
  5. CREAR backend/src/controllers/exportController.js — Project.findByPk con includes anidados completos
  6. MODIFICAR backend/src/controllers/taskController.js — añadir fire-and-forget ActivityLog.create(...) en createTask y updateTask

  Fase 3: Routes backend

  7. MODIFICAR backend/src/routes/projects.js — añadir 3 rutas:
  router.get('/:id/metrics', getProjectMetrics);
  router.get('/:id/activity', getProjectActivity);
  router.get('/:id/export', exportProject);

  Fase 4: API layer frontend

  8. CREAR frontend/src/api/metrics.js
  9. CREAR frontend/src/api/activity.js
  10. CREAR frontend/src/api/export.js

  Fase 5: UI frontend

  11. CREAR frontend/src/pages/DashboardPage.jsx — Breadcrumb + stat card (%) + donut chart (estados) + bar chart (horas)
  12. MODIFICAR frontend/src/App.jsx — agregar route /projects/:id/dashboard
  13. MODIFICAR frontend/src/pages/ProjectDetailPage.jsx — 3 cambios en 1 pasada:
    - Botón "Dashboard" en el header
    - SplitButton "Exportar" (JSON default + CSV en dropdown)
    - Panel toggleable "Historial de Actividad" al final de la página

  ---
  Decisiones clave

  - Aggregación de métricas en JS: consistente con el estilo de los controllers existentes (sin raw SQL)
  - ActivityLog sin updated_at: los logs son inmutables, { updatedAt: false } en Sequelize
  - Logs fire-and-forget: fallos de logging no interrumpen la respuesta al usuario
  - CSV generado en el frontend: evita dependencias nuevas en el backend; el backend siempre devuelve JSON estructurado
  - SplitButton: un solo botón "Exportar" con opción CSV en dropdown — no contamina el header
  - Panel toggleable: el historial está colapsado por defecto para no afectar el flujo actual del Kanban
  - Backend usa CommonJS: el código existente usa require/module.exports — los archivos nuevos siguen el mismo patrón para consistencia