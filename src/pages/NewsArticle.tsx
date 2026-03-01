import React from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import PageSEO from '@/components/PageSEO';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useNewsArticle } from '@/hooks/useMarketNews';
import DOMPurify from 'dompurify';

const NewsArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const state = location.state as { title?: string; category?: string } | null;

  const title = state?.title || slug?.replace(/-/g, ' ') || '';
  const category = state?.category || 'Crypto News';

  const { data: article, isLoading, error } = useNewsArticle(slug || '', title, category);

  return (
    <>
      <PageSEO
        title={article?.title || title}
        description={article?.description || `Latest ${category} update`}
        path={`/blog/news/${slug}`}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: article?.title || title, path: `/blog/news/${slug}` },
        ]}
      />
      <Navbar />
      <main className="min-h-screen bg-background pt-20">
        <article className="container mx-auto px-4 py-16 max-w-3xl">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-primary hover:underline mb-6 text-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Blog
          </Link>

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Generating article from latest market data...</p>
            </div>
          )}

          {error && (
            <div className="text-center py-20">
              <h1 className="text-2xl font-bold text-foreground mb-2">Unable to Load Article</h1>
              <p className="text-muted-foreground">Please try again later.</p>
            </div>
          )}

          {article && (
            <>
              <span className={`inline-block text-xs font-medium px-2.5 py-1 rounded-full mb-4 ${
                article.category === 'Crypto News'
                  ? 'bg-chart-1/10 text-chart-1'
                  : 'bg-chart-2/10 text-chart-2'
              }`}>
                {article.category}
              </span>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                {article.title}
              </h1>
              <p className="text-muted-foreground mb-8">{article.date}</p>
              <div
                className="prose prose-lg dark:prose-invert max-w-none text-foreground/90 leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(article.content_html || ''),
                }}
              />
            </>
          )}
        </article>
      </main>
      <Footer />
    </>
  );
};

export default NewsArticlePage;
