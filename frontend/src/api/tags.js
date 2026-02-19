import client from './client';

export const getProjectTags = (projectId) =>
  client.get(`/projects/${projectId}/tags`);

export const createTag = (projectId, data) =>
  client.post(`/projects/${projectId}/tags`, data);

export const deleteTag = (projectId, tagId) =>
  client.delete(`/projects/${projectId}/tags/${tagId}`);
