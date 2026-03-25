import client from './client';

export const getProjectExport = (projectId) => client.get(`/projects/${projectId}/export`);
