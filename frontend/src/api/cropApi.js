import axiosInstance from './axiosInstance';

export const listCrop = (data) => axiosInstance.post('/crops', data);
export const getMyCrops = () => axiosInstance.get('/crops/my');
export const getMarketplace = () => axiosInstance.get('/crops/marketplace');
export const getCropById = (id) => axiosInstance.get(`/crops/${id}`);
export const updateCrop = (id, data) => axiosInstance.put(`/crops/${id}`, data);
export const deleteCrop = (id) => axiosInstance.delete(`/crops/${id}`);
