import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { invalidatePortfolio } from '../src/presentation/hooks/invalidatePortfolio.ts';

test('edits refresh active associations and discard stale records before reopening another editor', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: false } } });
    const projects = ['projects', { deleted: false }];
    const skill = ['skill', 'selected'];
    let version = 1;
    const options = { queryKey: projects, queryFn: async () => version };
    await client.fetchQuery(options);
    const observer = new QueryObserver(client, options);
    const unsubscribe = observer.subscribe(() => {});
    try {
        client.setQueryData(skill, 1);
        client.setQueryData(['educations'], 1);
        version = 2;
        await invalidatePortfolio(client, 'experiences');
        assert.equal(observer.getCurrentResult().data, 2);
        assert.equal(client.getQueryData(skill), undefined);
        assert.equal(client.getQueryData(['educations']), 1);
        assert.equal(await client.fetchQuery({ queryKey: skill, queryFn: async () => version }), 2);
        for (const resource of ['projects', 'skills', 'educations']) {
            const list = ['skills', { deleted: true }];
            client.setQueryData(list, 1);
            await invalidatePortfolio(client, resource);
            assert.equal(client.getQueryData(list), undefined);
        }
    } finally {
        unsubscribe();
        client.clear();
    }
});
