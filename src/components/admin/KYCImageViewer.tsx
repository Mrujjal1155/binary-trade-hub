import React, { useEffect, useState } from 'react';
import { getSignedUrls } from '@/hooks/useSignedUrl';
import { Skeleton } from '@/components/ui/skeleton';
import { ImageOff } from 'lucide-react';

interface KYCImageViewerProps {
  frontImagePath: string;
  backImagePath: string | null;
  selfiePath: string | null;
}

const KYCImageViewer: React.FC<KYCImageViewerProps> = ({
  frontImagePath,
  backImagePath,
  selfiePath
}) => {
  const [signedUrls, setSignedUrls] = useState<{ [key: string]: string | null }>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUrls = async () => {
      setIsLoading(true);
      const paths = [frontImagePath, backImagePath, selfiePath].filter(Boolean) as string[];
      const urls = await getSignedUrls('kyc-documents', paths);
      setSignedUrls(urls);
      setIsLoading(false);
    };

    fetchUrls();
  }, [frontImagePath, backImagePath, selfiePath]);

  const renderImage = (label: string, path: string | null) => {
    if (!path) return null;

    const url = signedUrls[path];

    return (
      <div>
        <p className="text-sm text-muted-foreground mb-2">{label}</p>
        {isLoading ? (
          <Skeleton className="w-full h-40 rounded-lg" />
        ) : url ? (
          <a href={url} target="_blank" rel="noopener noreferrer">
            <img
              src={url}
              alt={label}
              className="w-full h-40 object-cover rounded-lg border hover:opacity-90 transition-opacity cursor-pointer"
              loading="lazy"
            />
          </a>
        ) : (
          <div className="w-full h-40 rounded-lg border bg-muted flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <ImageOff className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm">Failed to load</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <h4 className="font-semibold">Document Images</h4>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {renderImage('Front Side', frontImagePath)}
        {renderImage('Back Side', backImagePath)}
        {renderImage('Selfie', selfiePath)}
      </div>
    </div>
  );
};

export default KYCImageViewer;
