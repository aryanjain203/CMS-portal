import { useState, useRef, useEffect } from 'react';
import { Alert, Button, TextField, CircularProgress, Box, Typography, Tooltip, IconButton, InputAdornment } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import { uploadImage } from 'network/lib/media';
import { useSnackbar } from 'notistack';
import { useParams } from 'react-router-dom';

// TODO: Replace with the actual CDN URL pattern once confirmed
const buildImageUrl = (imageId) => `https://static.toiimg.com/photo/${imageId}.cms`;

// TODO: Replace 'imageId' with the actual field name returned by the backend API
const extractImageId = (responseData) => responseData?.imageMsId;
const toNumericMsid = (value) => {
    const normalized = Number(value);
    return Number.isInteger(normalized) ? normalized : null;
};

// Height shared between all inputs and buttons so everything sits on the same baseline
const FIELD_HEIGHT = 40;

const ImageUploadField = (props) => {
    const { formData, onChange, schema, name } = props;
    const { client, type } = useParams();
    const { enqueueSnackbar } = useSnackbar();
    const fileInputRef = useRef(null);

    // formData shape: { url: string, msid: number, width: string, height: string }
    const [imageUrl, setImageUrl] = useState(formData?.url || '');
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [previewVisible, setPreviewVisible] = useState(false);
    const [imageDimensions, setImageDimensions] = useState(
        formData?.width && formData?.height ? { width: parseInt(formData.width, 10), height: parseInt(formData.height, 10) } : null
    );

    // MSID edit state
    const [msidEditMode, setMsidEditMode] = useState(false);
    const [msidInputValue, setMsidInputValue] = useState('');
    const [msidUpdating, setMsidUpdating] = useState(false);

    // Sync incoming formData (e.g. after parent re-renders with saved data)
    useEffect(() => {
        if (formData?.url && formData.url !== imageUrl) {
            setImageUrl(formData.url);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData]);

    useEffect(() => {
        setPreviewVisible(!!imageUrl);
    }, [imageUrl]);

    const handleChooseFileClick = () => {
        if (fileInputRef.current) {
            fileInputRef.current.value = null;
            fileInputRef.current.click();
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setSelectedFile(file);
    };

    const handleUploadClick = async () => {
        if (!selectedFile) return;
        setUploading(true);
        try {
            const data = new FormData();
            data.append('image', selectedFile);
            const response = await uploadImage(client, type, data);
            const imageId = extractImageId(response.data);
            const numericMsid = toNumericMsid(imageId);
            if (numericMsid == null) throw new Error('Image ID not found in response');
            const url = buildImageUrl(numericMsid);
            const img = new Image();
            img.onload = () => {
                const dimensions = { width: img.naturalWidth, height: img.naturalHeight };
                setImageDimensions(dimensions);
                onChange({ url, msid: numericMsid, width: String(dimensions.width), height: String(dimensions.height) });
            };
            img.onerror = () => {
                onChange({ url, msid: numericMsid, width: '', height: '' });
            };
            img.src = url;
            setImageUrl(url);
            setPreviewVisible(true);
            setSelectedFile(null);
        } catch (err) {
            console.error('Image upload failed:', err);
            enqueueSnackbar(`Image upload failed: ${err?.response?.data?.message || err.message}`, { variant: 'error' });
        } finally {
            setUploading(false);
        }
    };

    // Shared: validate and apply a new MSID — loads image, updates URL + dimensions, calls onChange
    const applyMsid = (newMsid) => {
        const trimmed = newMsid.trim();
        if (!trimmed) {
            enqueueSnackbar('MSID cannot be empty', { variant: 'error' });
            return;
        }
        const numericMsid = toNumericMsid(trimmed);
        if (numericMsid == null) {
            enqueueSnackbar('MSID must be a valid number', { variant: 'error' });
            return;
        }
        setMsidUpdating(true);
        const newUrl = buildImageUrl(numericMsid);
        const img = new Image();
        img.onload = () => {
            const dimensions = { width: img.naturalWidth, height: img.naturalHeight };
            setImageDimensions(dimensions);
            setImageUrl(newUrl);
            setPreviewVisible(true);
            onChange({ url: newUrl, msid: numericMsid, width: String(dimensions.width), height: String(dimensions.height) });
            setMsidEditMode(false);
            setMsidInputValue('');
            setMsidUpdating(false);
        };
        img.onerror = () => {
            enqueueSnackbar('Invalid MSID — image could not be loaded. Please check and try again.', { variant: 'error' });
            setMsidUpdating(false);
        };
        img.src = newUrl;
    };

    const handleMsidEditClick = () => {
        setMsidInputValue(msid);
        setMsidEditMode(true);
    };

    const handleMsidCancelClick = () => {
        setMsidEditMode(false);
        setMsidInputValue('');
    };

    const handleMsidApplyClick = () => {
        if (msidInputValue.trim() === msid) {
            setMsidEditMode(false);
            return;
        }
        applyMsid(msidInputValue);
    };

    const handleMsidKeyDown = (e) => {
        if (e.key === 'Enter') handleMsidApplyClick();
        if (e.key === 'Escape') handleMsidCancelClick();
    };

    const handleImageLoad = (e) => {
        setImageDimensions({ width: e.target.naturalWidth, height: e.target.naturalHeight });
    };

    const { title, description } = schema || {};
    const msid = formData?.msid != null ? String(formData.msid) : '';
    const hasExistingMsid = Boolean(msid);

    // No existing MSID → field is always in edit mode so user can type one in
    const isEditing = !hasExistingMsid || msidEditMode;
    const msidDisplayValue = isEditing ? msidInputValue : msid;

    const msidEndAdornment = (
        <InputAdornment position="end">
            {!isEditing ? (
                <Tooltip title="Edit MSID" arrow placement="top">
                    <IconButton size="small" onClick={handleMsidEditClick} disabled={uploading || msidUpdating} edge="end">
                        <EditIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            ) : (
                <>
                    <Tooltip title="Apply" arrow placement="top">
                        {/* span needed so Tooltip works on a disabled button */}
                        <span>
                            <IconButton
                                size="small"
                                onClick={handleMsidApplyClick}
                                disabled={msidUpdating || !msidInputValue.trim()}
                                color="primary"
                                edge="end"
                            >
                                {msidUpdating ? <CircularProgress size={14} color="inherit" /> : <CheckIcon fontSize="small" />}
                            </IconButton>
                        </span>
                    </Tooltip>
                    {hasExistingMsid && (
                        <Tooltip title="Cancel" arrow placement="top">
                            <IconButton size="small" onClick={handleMsidCancelClick} disabled={msidUpdating} edge="end">
                                <CloseIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                </>
            )}
        </InputAdornment>
    );

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
            <Typography variant="h6">{name || title}</Typography>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />

            <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                {/* Left column */}
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {/* Row 1: MSID (icons inside) | divider | Select New Image | Upload */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <TextField
                            label="MSID"
                            value={msidDisplayValue}
                            onChange={isEditing ? (e) => setMsidInputValue(e.target.value) : undefined}
                            onKeyDown={isEditing ? handleMsidKeyDown : undefined}
                            variant="outlined"
                            size="small"
                            placeholder={!hasExistingMsid ? 'Enter MSID or upload image' : ''}
                            disabled={msidUpdating}
                            autoFocus={msidEditMode}
                            InputProps={{
                                readOnly: !isEditing,
                                endAdornment: msidEndAdornment
                            }}
                            sx={{
                                width: 220,
                                '& input': { overflow: 'hidden', textOverflow: 'ellipsis' },
                                ...(isEditing && {
                                    '& .MuiOutlinedInput-root fieldset': {
                                        borderColor: 'primary.main',
                                        borderWidth: 2
                                    }
                                })
                            }}
                        />

                        {/* Vertical divider */}
                        <Box sx={{ width: '1px', height: 28, bgcolor: 'divider', mx: 0.5, flexShrink: 0 }} />

                        {/* Select New Image */}
                        <Button
                            variant="outlined"
                            startIcon={<AttachFileIcon />}
                            onClick={handleChooseFileClick}
                            disabled={uploading || msidUpdating}
                            size="small"
                            sx={{ height: FIELD_HEIGHT }}
                        >
                            Select New Image
                        </Button>

                        {/* Filename + Upload — inline in Row 1 once a file is picked */}
                        {selectedFile && (
                            <>
                                <Button
                                    variant="contained"
                                    startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <CloudUploadIcon />}
                                    onClick={handleUploadClick}
                                    disabled={uploading}
                                    size="small"
                                    sx={{ height: FIELD_HEIGHT, flexShrink: 0 }}
                                >
                                    {uploading ? 'Uploading…' : 'Upload'}
                                </Button>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: 'text.secondary',
                                        maxWidth: 140,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        alignSelf: 'center',
                                        flexShrink: 1
                                    }}
                                    title={selectedFile.name}
                                >
                                    {selectedFile.name}
                                </Typography>
                                <Tooltip title="Deselect file" arrow placement="top">
                                    <IconButton
                                        size="small"
                                        onClick={() => setSelectedFile(null)}
                                        disabled={uploading}
                                        sx={{ alignSelf: 'center' }}
                                    >
                                        <CloseIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </>
                        )}
                    </Box>

                    {/* Row 2: Image URL + Width + Height */}
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                        <TextField
                            label={title || 'Image URL'}
                            helperText={description || ''}
                            value={imageUrl}
                            variant="outlined"
                            InputProps={{ readOnly: true }}
                            placeholder="Auto-filled after upload or MSID entry"
                            size="small"
                            sx={{ flex: 1, minWidth: 200 }}
                        />
                        <TextField
                            label="Width (px)"
                            value={imageDimensions?.width ?? ''}
                            variant="outlined"
                            InputProps={{ readOnly: true }}
                            size="small"
                            sx={{ width: 100 }}
                        />
                        <TextField
                            label="Height (px)"
                            value={imageDimensions?.height ?? ''}
                            variant="outlined"
                            InputProps={{ readOnly: true }}
                            size="small"
                            sx={{ width: 100 }}
                        />
                    </Box>
                </Box>

                {/* Right column: image preview — always shown for layout consistency */}
                <Box sx={{ flexShrink: 0 }}>
                    <Box
                        sx={{
                            width: 120,
                            height: 120,
                            border: '1px dashed',
                            borderColor: previewVisible && imageUrl ? 'divider' : 'grey.300',
                            borderRadius: 1,
                            overflow: 'hidden',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: 'grey.50',
                            boxShadow: previewVisible && imageUrl ? 1 : 0,
                            p: 0.5
                        }}
                    >
                        {previewVisible && imageUrl ? (
                            <img
                                src={imageUrl}
                                alt="Uploaded preview"
                                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block' }}
                                onLoad={handleImageLoad}
                                onError={() => setPreviewVisible(false)}
                            />
                        ) : (
                            <ImageOutlinedIcon sx={{ fontSize: 40, color: 'grey.300' }} />
                        )}
                    </Box>
                </Box>
            </Box>

            {uploading && (
                <Alert severity="warning" sx={{ mt: 0.5 }}>
                    Please don&apos;t leave this page — your image is currently being uploaded to Denmark.
                </Alert>
            )}
        </Box>
    );
};

export default ImageUploadField;
