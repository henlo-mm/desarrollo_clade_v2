import React, { useState, useEffect, useRef } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { MultiSelect } from 'primereact/multiselect';
import { Toast } from 'primereact/toast';
import * as tasksApi from '../../api/tasks';
import * as tagsApi from '../../api/tags';

const TAG_COLORS = [
  '#818cf8', '#34d399', '#f87171', '#fbbf24',
  '#60a5fa', '#a78bfa', '#f472b6', '#94a3b8',
];

const priorityOptions = [
  { label: 'Alta', value: 'alta' },
  { label: 'Media', value: 'media' },
  { label: 'Baja', value: 'baja' },
];

const statusOptions = [
  { label: 'Backlog', value: 'backlog' },
  { label: 'En Progreso', value: 'en_progreso' },
  { label: 'Testing', value: 'testing' },
  { label: 'Terminada', value: 'terminada' },
];

const TaskFormDialog = ({ visible, task, projectId, defaultStatus = 'backlog', onHide, onSave }) => {
  const toast = useRef(null);
  const [loading, setLoading] = useState(false);
  const [availableTags, setAvailableTags] = useState([]);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState(TAG_COLORS[0]);
  const [creatingTag, setCreatingTag] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'media',
    status: 'backlog',
    estimated_hours: 0,
    tagIds: [],
  });

  useEffect(() => {
    if (visible && projectId) {
      tagsApi.getProjectTags(projectId)
        .then(setAvailableTags)
        .catch(() => {});
    }
  }, [visible, projectId]);

  useEffect(() => {
    if (visible) {
      if (task) {
        setForm({
          title: task.title || '',
          description: task.description || '',
          priority: task.priority || 'media',
          status: task.status || 'backlog',
          estimated_hours: parseFloat(task.estimated_hours) || 0,
          tagIds: task.tags?.map(t => t.id) || [],
        });
      } else {
        setForm({ title: '', description: '', priority: 'media', status: defaultStatus, estimated_hours: 0, tagIds: [] });
      }
      setNewTagName('');
      setNewTagColor(TAG_COLORS[0]);
    }
  }, [visible, task, defaultStatus]);

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    setCreatingTag(true);
    try {
      const tag = await tagsApi.createTag(projectId, { name: newTagName.trim(), color: newTagColor });
      setAvailableTags(prev => [...prev, tag].sort((a, b) => a.name.localeCompare(b.name)));
      setForm(prev => ({ ...prev, tagIds: [...prev.tagIds, tag.id] }));
      setNewTagName('');
    } catch (error) {
      toast.current.show({ severity: 'error', summary: 'Error', detail: error.message });
    } finally {
      setCreatingTag(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'El título de la tarea es requerido' });
      return;
    }

    setLoading(true);
    try {
      if (task) {
        await tasksApi.updateTask(projectId, task.id, form);
        toast.current.show({ severity: 'success', summary: 'Éxito', detail: 'Tarea actualizada correctamente' });
      } else {
        await tasksApi.createTask(projectId, form);
        toast.current.show({ severity: 'success', summary: 'Éxito', detail: 'Tarea creada correctamente' });
      }
      onSave();
    } catch (error) {
      toast.current.show({ severity: 'error', summary: 'Error', detail: error.message });
    } finally {
      setLoading(false);
    }
  };

  const tagItemTemplate = (tag) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: tag.color, flexShrink: 0 }}></span>
      {tag.name}
    </div>
  );

  const footer = (
    <div className="flex justify-content-end gap-2">
      <Button label="Cancelar" icon="pi pi-times" text onClick={onHide} disabled={loading} />
      <Button
        label={task ? 'Actualizar' : 'Crear tarea'}
        icon="pi pi-check"
        onClick={handleSubmit}
        loading={loading}
      />
    </div>
  );

  return (
    <>
      <Toast ref={toast} />
      <Dialog
        header={
          <div className="flex align-items-center gap-2">
            <i className="pi pi-check-square" style={{ color: '#818cf8' }}></i>
            <span>{task ? 'Editar Tarea' : 'Nueva Tarea'}</span>
          </div>
        }
        visible={visible}
        style={{ width: '540px' }}
        onHide={onHide}
        footer={footer}
        modal
        draggable={false}
        resizable={false}
      >
        <div className="flex flex-column gap-4 pt-2">
          <div>
            <label className="block mb-2" style={{ color: '#94a3b8', fontSize: '0.875rem', fontWeight: 500 }}>
              Título <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <InputText
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full"
              placeholder="Ej: Implementar endpoint de autenticación"
              autoFocus
            />
          </div>

          <div>
            <label className="block mb-2" style={{ color: '#94a3b8', fontSize: '0.875rem', fontWeight: 500 }}>
              Descripción
            </label>
            <InputTextarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full"
              rows={3}
              placeholder="Detalla qué hay que hacer, criterios de aceptación, notas..."
              autoResize
            />
          </div>

          <div className="grid">
            <div className="col-6">
              <label className="block mb-2" style={{ color: '#94a3b8', fontSize: '0.875rem', fontWeight: 500 }}>
                Prioridad
              </label>
              <Dropdown
                value={form.priority}
                options={priorityOptions}
                onChange={(e) => setForm({ ...form, priority: e.value })}
                className="w-full"
              />
            </div>
            <div className="col-6">
              <label className="block mb-2" style={{ color: '#94a3b8', fontSize: '0.875rem', fontWeight: 500 }}>
                Estado
              </label>
              <Dropdown
                value={form.status}
                options={statusOptions}
                onChange={(e) => setForm({ ...form, status: e.value })}
                className="w-full"
              />
            </div>
          </div>

          <div>
            <label className="block mb-2" style={{ color: '#94a3b8', fontSize: '0.875rem', fontWeight: 500 }}>
              Estimación de horas
            </label>
            <InputNumber
              value={form.estimated_hours}
              onValueChange={(e) => setForm({ ...form, estimated_hours: e.value || 0 })}
              className="w-full"
              min={0}
              max={999}
              step={0.5}
              minFractionDigits={0}
              maxFractionDigits={1}
              suffix=" h"
              placeholder="0 h"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block mb-2" style={{ color: '#94a3b8', fontSize: '0.875rem', fontWeight: 500 }}>
              Tags
            </label>
            <MultiSelect
              value={form.tagIds}
              options={availableTags}
              optionLabel="name"
              optionValue="id"
              onChange={(e) => setForm({ ...form, tagIds: e.value })}
              placeholder="Seleccionar tags..."
              display="chip"
              itemTemplate={tagItemTemplate}
              className="w-full"
              emptyMessage="No hay tags. Crea uno abajo."
            />

            {/* Crear nuevo tag */}
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.5rem' }}>
              <InputText
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="Nuevo tag..."
                style={{ flex: 1, fontSize: '0.85rem' }}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateTag()}
              />
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                {TAG_COLORS.map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewTagColor(color)}
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      backgroundColor: color,
                      border: newTagColor === color ? '2px solid #e2e8f0' : '2px solid transparent',
                      cursor: 'pointer',
                      padding: 0,
                      flexShrink: 0,
                    }}
                  />
                ))}
              </div>
              <Button
                icon="pi pi-plus"
                size="small"
                outlined
                onClick={handleCreateTag}
                loading={creatingTag}
                disabled={!newTagName.trim()}
                tooltip="Crear tag"
                tooltipOptions={{ position: 'top' }}
              />
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
};

export default TaskFormDialog;
