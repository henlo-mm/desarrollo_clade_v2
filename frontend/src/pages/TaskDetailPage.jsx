import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Toast } from 'primereact/toast';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { ProgressSpinner } from 'primereact/progressspinner';
import { BreadCrumb } from 'primereact/breadcrumb';
import { Checkbox } from 'primereact/checkbox';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import AIDecomposer from '../components/AI/AIDecomposer';
import TaskFormDialog from '../components/Tasks/TaskFormDialog';
import * as tasksApi from '../api/tasks';
import * as subtasksApi from '../api/subtasks';
import * as projectsApi from '../api/projects';

const priorityConfig = {
  alta: { label: 'Alta', severity: 'danger', icon: 'pi-arrow-up' },
  media: { label: 'Media', severity: 'warning', icon: 'pi-minus' },
  baja: { label: 'Baja', severity: 'success', icon: 'pi-arrow-down' },
};

const statusConfig = {
  backlog: { label: 'Backlog', severity: 'secondary', icon: 'pi-inbox' },
  en_progreso: { label: 'En Progreso', severity: 'warning', icon: 'pi-sync' },
  testing: { label: 'Testing', severity: 'info', icon: 'pi-search' },
  terminada: { label: 'Terminada', severity: 'success', icon: 'pi-check-circle' },
};

const statusOptions = [
  { label: 'Backlog', value: 'backlog' },
  { label: 'En Progreso', value: 'en_progreso' },
  { label: 'Testing', value: 'testing' },
  { label: 'Terminada', value: 'terminada' },
];

const TaskDetailPage = () => {
  const { projectId, taskId } = useParams();
  const navigate = useNavigate();
  const toast = useRef(null);
  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiDialogVisible, setAiDialogVisible] = useState(false);
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Subtask inline creation state
  const [addingTopLevel, setAddingTopLevel] = useState(false);
  const [topLevelTitle, setTopLevelTitle] = useState('');
  const [addingChildTo, setAddingChildTo] = useState(null); // subtask id
  const [childTitle, setChildTitle] = useState('');
  const [savingSubtask, setSavingSubtask] = useState(false);

  const fetchTask = async () => {
    try {
      setLoading(true);
      const [taskData, projectData] = await Promise.all([
        tasksApi.getTask(projectId, taskId),
        projectsApi.getProject(projectId),
      ]);
      setTask(taskData);
      setProject(projectData);
    } catch (error) {
      toast.current?.show({ severity: 'error', summary: 'Error', detail: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTask();
  }, [projectId, taskId]);

  const handleSubtaskToggle = async (subtask) => {
    try {
      await subtasksApi.updateSubtask(projectId, taskId, subtask.id, {
        ...subtask,
        is_completed: !subtask.is_completed,
      });
      fetchTask();
    } catch (error) {
      toast.current.show({ severity: 'error', summary: 'Error', detail: error.message });
    }
  };

  const handleDeleteSubtask = (subtask) => {
    confirmDialog({
      message: `¿Eliminar la subtarea "${subtask.title}"?`,
      header: 'Confirmar',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await subtasksApi.deleteSubtask(projectId, taskId, subtask.id);
          toast.current.show({ severity: 'success', summary: 'Éxito', detail: 'Subtarea eliminada' });
          fetchTask();
        } catch (error) {
          toast.current.show({ severity: 'error', summary: 'Error', detail: error.message });
        }
      },
    });
  };

  const handleAddTopLevelSubtask = async () => {
    if (!topLevelTitle.trim()) return;
    setSavingSubtask(true);
    try {
      await subtasksApi.createSubtask(projectId, taskId, { title: topLevelTitle.trim() });
      setTopLevelTitle('');
      setAddingTopLevel(false);
      fetchTask();
    } catch (error) {
      toast.current.show({ severity: 'error', summary: 'Error', detail: error.message });
    } finally {
      setSavingSubtask(false);
    }
  };

  const handleAddChildSubtask = async (parentSubtask) => {
    if (!childTitle.trim()) return;
    setSavingSubtask(true);
    try {
      await subtasksApi.createSubtask(projectId, taskId, {
        title: childTitle.trim(),
        parent_subtask_id: parentSubtask.id,
      });
      setChildTitle('');
      setAddingChildTo(null);
      fetchTask();
    } catch (error) {
      toast.current.show({ severity: 'error', summary: 'Error', detail: error.message });
    } finally {
      setSavingSubtask(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      await tasksApi.updateTask(projectId, taskId, { ...task, status: newStatus });
      setTask(prev => ({ ...prev, status: newStatus }));
      toast.current.show({ severity: 'success', summary: 'Estado actualizado', detail: statusConfig[newStatus]?.label });
    } catch (error) {
      toast.current.show({ severity: 'error', summary: 'Error', detail: error.message });
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <ProgressSpinner />
      </div>
    );
  }

  if (!task) return null;

  const allSubtasks = task.subtasks?.flatMap(s => [s, ...(s.children || [])]) || [];
  const completedSubtasks = allSubtasks.filter(s => s.is_completed).length;
  const totalSubtasks = allSubtasks.length;
  const subtaskProgress = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;
  const totalEstimatedHours = allSubtasks.reduce((acc, s) => acc + parseFloat(s.estimated_hours || 0), 0);

  const breadcrumbHome = { icon: 'pi pi-home', command: () => navigate('/') };
  const breadcrumbItems = [
    { label: project?.name || 'Proyecto', command: () => navigate(`/projects/${projectId}`) },
    { label: task.title },
  ];

  const inlineInputStyle = {
    backgroundColor: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '6px',
    padding: '0.4rem 0.6rem',
    color: '#e2e8f0',
    fontSize: '0.85rem',
    outline: 'none',
    flex: 1,
  };

  const renderSubtaskRow = (subtask, isChild = false) => (
    <div
      key={subtask.id}
      style={{
        backgroundColor: isChild ? '#070f1a' : '#0f172a',
        border: `1px solid ${subtask.is_completed ? '#1e3a2e' : isChild ? '#1e293b' : '#334155'}`,
        borderRadius: '8px',
        padding: '0.75rem 1rem',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.75rem',
        marginLeft: isChild ? '2rem' : '0',
      }}
    >
      <Checkbox
        checked={subtask.is_completed}
        onChange={() => handleSubtaskToggle(subtask)}
        style={{ marginTop: '1px', flexShrink: 0 }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{
            color: subtask.is_completed ? '#475569' : '#e2e8f0',
            textDecoration: subtask.is_completed ? 'line-through' : 'none',
            fontWeight: 500,
            fontSize: '0.9rem',
            lineHeight: 1.3,
            flex: 1,
          }}>
            {subtask.title}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
            <Tag
              value={priorityConfig[subtask.priority]?.label || subtask.priority}
              severity={priorityConfig[subtask.priority]?.severity}
              style={{ fontSize: '0.7rem' }}
            />
            {parseFloat(subtask.estimated_hours) > 0 && (
              <span style={{ color: '#64748b', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                <i className="pi pi-clock" style={{ fontSize: '0.7rem', marginRight: '2px' }}></i>
                {subtask.estimated_hours}h
              </span>
            )}
            <Button
              icon="pi pi-trash"
              size="small"
              text
              rounded
              severity="danger"
              onClick={() => handleDeleteSubtask(subtask)}
              style={{ width: '1.5rem', height: '1.5rem' }}
              tooltip="Eliminar"
              tooltipOptions={{ position: 'top' }}
            />
          </div>
        </div>
        {subtask.description && (
          <p style={{
            margin: '0.25rem 0 0',
            color: subtask.is_completed ? '#334155' : '#64748b',
            fontSize: '0.825rem',
            lineHeight: 1.4,
          }}>
            {subtask.description}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="page-container" style={{ maxWidth: '900px' }}>
      <Toast ref={toast} />
      <ConfirmDialog />

      <BreadCrumb
        model={breadcrumbItems}
        home={breadcrumbHome}
        style={{ background: 'transparent', border: 'none', padding: '0 0 1rem' }}
      />

      {/* Task header card */}
      <div style={{
        backgroundColor: '#1e293b',
        border: '1px solid #334155',
        borderRadius: '12px',
        padding: '1.5rem',
        marginBottom: '1.5rem',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: '0 0 0.75rem', color: '#e2e8f0', fontSize: '1.4rem', fontWeight: 700, lineHeight: 1.3 }}>
              {task.title}
            </h1>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem', alignItems: 'center' }}>
              <Tag
                value={priorityConfig[task.priority]?.label || task.priority}
                severity={priorityConfig[task.priority]?.severity}
                icon={`pi ${priorityConfig[task.priority]?.icon}`}
              />
              {task.tags?.map(tag => (
                <span
                  key={tag.id}
                  style={{
                    backgroundColor: tag.color + '26',
                    color: tag.color,
                    border: `1px solid ${tag.color}66`,
                    borderRadius: '12px',
                    padding: '2px 10px',
                    fontSize: '0.78rem',
                    fontWeight: 500,
                  }}
                >
                  {tag.name}
                </span>
              ))}
            </div>

            {task.description && (
              <p style={{ margin: '0 0 1rem', color: '#94a3b8', lineHeight: 1.6, fontSize: '0.9rem' }}>
                {task.description}
              </p>
            )}

            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {parseFloat(task.estimated_hours) > 0 && (
                <span style={{ color: '#64748b', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <i className="pi pi-clock" style={{ fontSize: '0.8rem' }}></i>
                  Estimación: <strong style={{ color: '#94a3b8', marginLeft: '3px' }}>{task.estimated_hours}h</strong>
                </span>
              )}
              {totalSubtasks > 0 && (
                <span style={{ color: '#64748b', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <i className="pi pi-list" style={{ fontSize: '0.8rem' }}></i>
                  Subtareas: <strong style={{ color: '#94a3b8', marginLeft: '3px' }}>{completedSubtasks}/{totalSubtasks}</strong>
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-end', minWidth: '160px' }}>
            <Dropdown
              value={task.status}
              options={statusOptions}
              onChange={(e) => handleStatusChange(e.value)}
              disabled={updatingStatus}
              style={{ width: '160px' }}
            />
            <Button
              label="Editar tarea"
              icon="pi pi-pencil"
              size="small"
              text
              severity="secondary"
              onClick={() => setEditDialogVisible(true)}
              style={{ width: '160px' }}
            />
          </div>
        </div>
      </div>

      {/* Subtasks section */}
      <div style={{
        backgroundColor: '#1e293b',
        border: '1px solid #334155',
        borderRadius: '12px',
        padding: '1.5rem',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <h2 style={{ margin: 0, color: '#e2e8f0', fontSize: '1.1rem', fontWeight: 600 }}>Subtareas</h2>
            {totalSubtasks > 0 && (
              <span style={{
                backgroundColor: '#334155',
                color: '#94a3b8',
                borderRadius: '12px',
                padding: '2px 8px',
                fontSize: '0.78rem',
                fontWeight: 600,
              }}>
                {completedSubtasks}/{totalSubtasks}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button
              label="Agregar"
              icon="pi pi-plus"
              severity="secondary"
              size="small"
              outlined
              onClick={() => { setAddingTopLevel(true); setAddingChildTo(null); }}
              style={{ whiteSpace: 'nowrap' }}
            />
            <Button
              label="Descomponer con IA"
              icon="pi pi-sparkles"
              severity="secondary"
              size="small"
              onClick={() => setAiDialogVisible(true)}
              style={{ whiteSpace: 'nowrap' }}
            />
          </div>
        </div>

        {/* Progress bar */}
        {totalSubtasks > 0 && (
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ color: '#64748b', fontSize: '0.8rem' }}>Progreso de subtareas</span>
              <span style={{ color: subtaskProgress === 100 ? '#10b981' : '#818cf8', fontSize: '0.8rem', fontWeight: 600 }}>
                {subtaskProgress}%
              </span>
            </div>
            <div style={{ backgroundColor: '#334155', borderRadius: '4px', height: '6px', overflow: 'hidden' }}>
              <div style={{
                width: `${subtaskProgress}%`,
                height: '100%',
                backgroundColor: subtaskProgress === 100 ? '#10b981' : '#818cf8',
                borderRadius: '4px',
                transition: 'width 0.4s ease',
              }}></div>
            </div>
          </div>
        )}

        {/* Inline add top-level subtask */}
        {addingTopLevel && (
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', alignItems: 'center' }}>
            <InputText
              value={topLevelTitle}
              onChange={(e) => setTopLevelTitle(e.target.value)}
              placeholder="Título de la subtarea..."
              style={{ flex: 1 }}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddTopLevelSubtask();
                if (e.key === 'Escape') { setAddingTopLevel(false); setTopLevelTitle(''); }
              }}
            />
            <Button
              icon="pi pi-check"
              size="small"
              onClick={handleAddTopLevelSubtask}
              loading={savingSubtask}
              disabled={!topLevelTitle.trim()}
            />
            <Button
              icon="pi pi-times"
              size="small"
              text
              severity="secondary"
              onClick={() => { setAddingTopLevel(false); setTopLevelTitle(''); }}
            />
          </div>
        )}

        {task.subtasks?.length === 0 && !addingTopLevel ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
            <i className="pi pi-sparkles" style={{ fontSize: '2.5rem', color: '#334155' }}></i>
            <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem' }}>
              No hay subtareas. Agrégalas manualmente o usa la IA para descomponer esta tarea.
            </p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Button
                label="Agregar subtarea"
                icon="pi pi-plus"
                size="small"
                outlined
                onClick={() => setAddingTopLevel(true)}
              />
              <Button
                label="Descomponer con IA"
                icon="pi pi-sparkles"
                size="small"
                onClick={() => setAiDialogVisible(true)}
              />
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {task.subtasks?.map((subtask) => (
              <div key={subtask.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {renderSubtaskRow(subtask, false)}

                {/* Children */}
                {subtask.children?.map(child => renderSubtaskRow(child, true))}

                {/* Add child subtask */}
                {addingChildTo === subtask.id ? (
                  <div style={{ display: 'flex', gap: '0.5rem', marginLeft: '2rem', alignItems: 'center' }}>
                    <InputText
                      value={childTitle}
                      onChange={(e) => setChildTitle(e.target.value)}
                      placeholder="Título de la sub-subtarea..."
                      style={{ flex: 1 }}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddChildSubtask(subtask);
                        if (e.key === 'Escape') { setAddingChildTo(null); setChildTitle(''); }
                      }}
                    />
                    <Button
                      icon="pi pi-check"
                      size="small"
                      onClick={() => handleAddChildSubtask(subtask)}
                      loading={savingSubtask}
                      disabled={!childTitle.trim()}
                    />
                    <Button
                      icon="pi pi-times"
                      size="small"
                      text
                      severity="secondary"
                      onClick={() => { setAddingChildTo(null); setChildTitle(''); }}
                    />
                  </div>
                ) : (
                  <Button
                    label="Sub-subtarea"
                    icon="pi pi-plus"
                    size="small"
                    text
                    severity="secondary"
                    style={{ marginLeft: '2rem', alignSelf: 'flex-start', fontSize: '0.78rem', padding: '2px 6px' }}
                    onClick={() => { setAddingChildTo(subtask.id); setAddingTopLevel(false); setChildTitle(''); }}
                  />
                )}
              </div>
            ))}

            {/* Summary */}
            {totalSubtasks > 0 && (
              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '1.5rem',
                marginTop: '0.75rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid #1e293b',
              }}>
                <span style={{ color: '#64748b', fontSize: '0.875rem' }}>
                  Horas estimadas (subtareas):
                  <strong style={{ color: '#94a3b8', marginLeft: '4px' }}>{totalEstimatedHours.toFixed(1)}h</strong>
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <AIDecomposer
        visible={aiDialogVisible}
        taskTitle={task.title}
        taskDescription={task.description}
        projectId={projectId}
        taskId={taskId}
        onHide={() => setAiDialogVisible(false)}
        onSave={fetchTask}
      />

      <TaskFormDialog
        visible={editDialogVisible}
        task={task}
        projectId={projectId}
        onHide={() => setEditDialogVisible(false)}
        onSave={() => { setEditDialogVisible(false); fetchTask(); }}
      />
    </div>
  );
};

export default TaskDetailPage;
