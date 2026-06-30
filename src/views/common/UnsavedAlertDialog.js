import { useEffect } from 'react';

export default function UnsavedAlertDialog({ isBlocking = false }) {
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (isBlocking) {
                e.preventDefault();
                e.returnValue = '';
                return '';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [isBlocking]);

    return null;
}
