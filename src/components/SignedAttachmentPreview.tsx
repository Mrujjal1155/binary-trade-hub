import React from 'react';
import { FileText, Download } from 'lucide-react';
import { useSignedUrl } from '@/hooks/useSignedUrl';

const isImageFile = (fileName: string) => {
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  return imageExtensions.includes(ext);
};

interface SignedAttachmentPreviewProps {
  url: string;
  name: string;
}

const SignedAttachmentPreview: React.FC<SignedAttachmentPreviewProps> = ({ url, name }) => {
  const { signedUrl, isLoading } = useSignedUrl({
    bucket: 'ticket-attachments',
    path: url,
  });

  if (isLoading) {
    return (
      <div className="mt-3 p-2 rounded-lg bg-background/50 border border-border/50">
        <div className="h-12 flex items-center justify-center">
          <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  const displayUrl = signedUrl || url;

  return (
    <div className="mt-3 p-2 rounded-lg bg-background/50 border border-border/50">
      {isImageFile(name) ? (
        <a href={displayUrl} target="_blank" rel="noopener noreferrer" className="block">
          <img src={displayUrl} alt={name} className="max-w-full max-h-48 rounded-lg object-contain" />
        </a>
      ) : (
        <a
          href={displayUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-primary hover:underline"
        >
          <FileText className="w-4 h-4" />
          <span className="text-sm truncate">{name}</span>
          <Download className="w-4 h-4 ml-auto" />
        </a>
      )}
    </div>
  );
};

export { isImageFile };
export default SignedAttachmentPreview;
