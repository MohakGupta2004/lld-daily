import { Suspense } from 'react';
import { TOPICS } from '@/lib/curriculum';
import TopicClient from './topic-client';

export function generateStaticParams() {
  return TOPICS.map(topic => ({ id: topic.id }));
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <TopicClient />
    </Suspense>
  );
}
