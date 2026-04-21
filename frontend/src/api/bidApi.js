import axiosInstance from './axiosInstance';

export const placeBid            = (data) => axiosInstance.post('/bids', data);

// Full bid history for AuctionDetail (initial load — non-paginated)
export const getBidsForAuction   = (auctionId) =>
  axiosInstance.get(`/bids/auction/${auctionId}/all`);

// Paginated bid history
export const getBidsForAuctionPaged = (auctionId, page = 0, size = 20) =>
  axiosInstance.get(`/bids/auction/${auctionId}?page=${page}&size=${size}`);

export const getMyBids           = (page = 0, size = 10) =>
  axiosInstance.get(`/bids/my?page=${page}&size=${size}`);
