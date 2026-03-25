import client from './client';

export const getProjectActivity = (projectId) => client.get(`/projects/${projectId}/activity`);
