import client from './client';

export const getProjectMetrics = (projectId) => client.get(`/projects/${projectId}/metrics`);
