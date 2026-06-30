import axiosClient from 'network/apiClient';

export function getUser(data = {}) {
    return axiosClient.post(`/login/getuser`, JSON.stringify(data));
}
export function logoutUser() {
    return axiosClient.post(`/login/logout`, {}, { withCredentials: true });
}

// Google Auth API functions
export function authenticateWithGoogle(credential) {
    const data = {
        credential
    };
    return axiosClient.post(`/login/google-auth`, JSON.stringify(data));
}

export function authenticateWithCredentials(email, password) {
    const data = {
        email,
        password
    };
    return axiosClient.post(`/login/custom-auth`, JSON.stringify(data));
}

export function updatePassword(currentPassword, newPassword) {
    const data = {
        currentPassword,
        newPassword
    };
    return axiosClient.post(`/login/update-password`, JSON.stringify(data));
}
