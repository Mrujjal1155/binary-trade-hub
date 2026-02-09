import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UseSignedUrlOptions {
  bucket: string;
  path: string | null;
  expiresIn?: number;
}

export const useSignedUrl = ({ bucket, path, expiresIn = 3600 }: UseSignedUrlOptions) => {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!path) {
      setSignedUrl(null);
      return;
    }

    const fetchSignedUrl = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Extract path from full URL if needed
        let storagePath = path;
        
        // If it's a full URL, extract the path portion
        if (path.includes('/storage/v1/object/public/')) {
          const parts = path.split('/storage/v1/object/public/');
          if (parts[1]) {
            const bucketAndPath = parts[1];
            const bucketPrefix = `${bucket}/`;
            if (bucketAndPath.startsWith(bucketPrefix)) {
              storagePath = bucketAndPath.substring(bucketPrefix.length);
            }
          }
        }

        const { data: sessionData } = await supabase.auth.getSession();
        
        if (!sessionData.session) {
          setError('Not authenticated');
          setIsLoading(false);
          return;
        }

        const response = await supabase.functions.invoke('get-signed-url', {
          body: { bucket, path: storagePath, expiresIn }
        });

        if (response.error) {
          throw new Error(response.error.message);
        }

        if (response.data?.signedUrl) {
          setSignedUrl(response.data.signedUrl);
        } else {
          throw new Error('No signed URL returned');
        }
      } catch (err: any) {
        console.error('Error fetching signed URL:', err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSignedUrl();
  }, [bucket, path, expiresIn]);

  return { signedUrl, isLoading, error };
};

// Utility function to get multiple signed URLs
export const getSignedUrls = async (
  bucket: string,
  paths: (string | null)[]
): Promise<{ [key: string]: string | null }> => {
  const results: { [key: string]: string | null } = {};
  
  const { data: sessionData } = await supabase.auth.getSession();
  
  if (!sessionData.session) {
    paths.forEach(path => {
      if (path) results[path] = null;
    });
    return results;
  }

  await Promise.all(
    paths.filter(Boolean).map(async (path) => {
      if (!path) return;
      
      try {
        // Extract storage path from full URL
        let storagePath = path;
        
        if (path.includes('/storage/v1/object/public/')) {
          const parts = path.split('/storage/v1/object/public/');
          if (parts[1]) {
            const bucketAndPath = parts[1];
            const bucketPrefix = `${bucket}/`;
            if (bucketAndPath.startsWith(bucketPrefix)) {
              storagePath = bucketAndPath.substring(bucketPrefix.length);
            }
          }
        }

        const response = await supabase.functions.invoke('get-signed-url', {
          body: { bucket, path: storagePath, expiresIn: 3600 }
        });

        if (response.data?.signedUrl) {
          results[path] = response.data.signedUrl;
        } else {
          results[path] = null;
        }
      } catch (err) {
        console.error('Error fetching signed URL for', path, err);
        results[path] = null;
      }
    })
  );

  return results;
};
