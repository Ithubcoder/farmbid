import axiosInstance from './axiosInstance';

export const getPendingCrops = () => axiosInstance.get('/admin/crops/pending');
export const approveCrop = (id, scheduleData) => axiosInstance.put(`/admin/crops/${id}/approve`, scheduleData || {});
export const rejectCrop = (id) => axiosInstance.put(`/admin/crops/${id}/reject`);
export const getAdminAuctions = () => axiosInstance.get('/admin/auctions');
export const endAuction = (id) => axiosInstance.put(`/admin/auctions/${id}/end`);
export const getAllUsers = () => axiosInstance.get('/admin/users');
