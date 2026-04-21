import axiosInstance from './axiosInstance';

export const getActiveAuctions       = (page = 0, size = 9) =>
  axiosInstance.get(`/auctions?page=${page}&size=${size}`);

export const getAllAuctions           = () => axiosInstance.get('/auctions/all');
export const getAuctionById          = (id) => axiosInstance.get(`/auctions/${id}`);
