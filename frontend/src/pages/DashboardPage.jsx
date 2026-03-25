import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Toast } from 'primereact/toast';
import { ProgressSpinner } from 'primereact/progressspinner';
import { BreadCrumb } from 'primereact/breadcrumb';
import { Chart } from 'primereact/chart';
import * as metricsApi from '../api/metrics';
import * as projectsApi from '../api/projects';

const DashboardPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useRef(null);
  const [metrics, setMetrics] = useState(null);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [metricsData, projectData] = await Promise.all([
          metricsApi.getProjectMetrics(id),
          projectsApi.getProject(id),
        ]);
        setMetrics(metricsData);
        setProject(projectData);
      } catch (error) {
        toast.current?.show({ severity: 'error', summary: 'Error', detail: error.message });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <ProgressSpinner />
      </div>
    );
  }

  if (!metrics || !project) return null;

  const breadcrumbItems = [
    { label: project.name, command: () => navigate(`/projects/${id}`) },
    { label: 'Dashboard' },
  ];
  const breadcrumbHome = { icon: 'pi pi-home', command: () => navigate('/') };

  const donutData = {
    labels: ['Backlog', 'En Progreso', 'Testing', 'Terminada'],
    datasets: [{
      data: [
        metrics.tasksByStatus.backlog,
        metrics.tasksByStatus.en_progreso,
        metrics.tasksByStatus.testing,
        metrics.tasksByStatus.terminada,
      ],
      backgroundColor: ['#64748b', '#f59e0b', '#8b5cf6', '#10b981'],
      hoverBackgroundColor: ['#475569', '#d97706', '#7c3aed', '#059669'],
    }],
  };

  const barData = {
    labels: [project.name],
    datasets: [
      {
        label: 'Horas Estimadas',
        data: [metrics.estimatedHours.total],
        backgroundColor: '#818cf8',
      },
      {
        label: 'Horas Completadas',
        data: [metrics.estimatedHours.completed],
        backgroundColor: '#10b981',
      },
    ],
  };

  const chartOptions = {
    plugins: {
      legend: {
        labels: { color: '#94a3b8' },
      },
    },
  };

  const barOptions = {
    ...chartOptions,
    scales: {
      x: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
      y: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' }, beginAtZero: true },
    },
  };

  return (
    <div className="page-container">
      <Toast ref={toast} />

      <BreadCrumb
        model={breadcrumbItems}
        home={breadcrumbHome}
        style={{ background: 'transparent', border: 'none', padding: '0 0 1rem', marginBottom: '0.5rem' }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ margin: 0, color: '#e2e8f0', fontSize: '1.5rem', fontWeight: 700 }}>
          Dashboard — {project.name}
        </h1>
        <Button
          label="Volver al proyecto"
          icon="pi pi-arrow-left"
          severity="secondary"
          outlined
          onClick={() => navigate(`/projects/${id}`)}
        />
      </div>

      {metrics.totalTasks === 0 ? (
        <div style={{
          backgroundColor: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '12px',
          padding: '3rem',
          textAlign: 'center',
          color: '#64748b',
        }}>
          <i className="pi pi-chart-bar" style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}></i>
          <p style={{ margin: 0, fontSize: '1rem' }}>No hay tareas en este proyecto aún.</p>
        </div>
      ) : (
        <>
          {/* Stat card: progreso general */}
          <div style={{
            backgroundColor: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1.5rem',
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: `conic-gradient(#818cf8 ${metrics.progressPercent * 3.6}deg, #334155 0deg)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                backgroundColor: '#1e293b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <span style={{ color: '#e2e8f0', fontWeight: 700, fontSize: '1rem' }}>
                  {metrics.progressPercent}%
                </span>
              </div>
            </div>
            <div>
              <h2 style={{ margin: '0 0 0.25rem', color: '#e2e8f0', fontSize: '1.1rem', fontWeight: 600 }}>
                Avance general del proyecto
              </h2>
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem' }}>
                {metrics.completedTasks} de {metrics.totalTasks} tareas completadas
              </p>
            </div>
          </div>

          {/* Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div style={{
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '12px',
              padding: '1.5rem',
            }}>
              <h3 style={{ margin: '0 0 1rem', color: '#e2e8f0', fontSize: '0.95rem', fontWeight: 600 }}>
                Tareas por estado
              </h3>
              <Chart type="doughnut" data={donutData} options={chartOptions} />
            </div>

            <div style={{
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '12px',
              padding: '1.5rem',
            }}>
              <h3 style={{ margin: '0 0 1rem', color: '#e2e8f0', fontSize: '0.95rem', fontWeight: 600 }}>
                Horas estimadas vs completadas
              </h3>
              <Chart type="bar" data={barData} options={barOptions} />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
