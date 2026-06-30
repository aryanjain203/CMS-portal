import axiosClient from '../apiClient';

// TODO: Replace '/v1/upload/image' with the actual backend endpoint
export function uploadImage(client, type, formData) {
    return axiosClient.post(`/configs/${client}/${type}/upload/image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
}
