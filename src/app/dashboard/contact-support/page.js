'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  MessageSquare,
  Search,
  RefreshCw,
  Mail,
  Clock,
  Phone,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { QueryService } from '@/lib/queryService';

const DELETE_PHRASE = 'Delete Profile Request';
const LIMIT = 10;

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Created' },
  { value: 'updatedAt', label: 'Updated' },
  { value: 'name', label: 'Name' },
  { value: 'email', label: 'Email' },
];

const isDeleteRequest = (q) => /delete profile request/i.test(q?.message || '');

const formatDate = (d) =>
  new Date(d).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function QueriesPage() {
  const [queries, setQueries] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState(''); // debounced value sent to API
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const reqId = useRef(0);

  // debounce search input → API search, reset to page 1
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError('');
    try {
      const { items, pagination: pg } = await QueryService.getAll({
        page,
        limit: LIMIT,
        search,
        sortBy,
        sortOrder,
      });
      if (id !== reqId.current) return; // stale response
      setQueries(items);
      setPagination(pg);
    } catch (err) {
      if (id !== reqId.current) return;
      setError(err.message || 'Failed to load queries');
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [page, search, sortBy, sortOrder]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleDeleteFilter = () => {
    setSearchInput((prev) => (prev === DELETE_PHRASE ? '' : DELETE_PHRASE));
  };

  const changeSortBy = (e) => {
    setSortBy(e.target.value);
    setPage(1);
  };

  const toggleSortOrder = () => {
    setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'));
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Queries</h1>
          <p className="text-sm text-muted-foreground">
            Support messages and profile delete requests from users
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="text-sm">
            Total: {pagination.total ?? 0}
          </Badge>
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, subject or message..."
            className="pl-9"
          />
        </div>

        <Button
          size="sm"
          variant={searchInput === DELETE_PHRASE ? 'secondary' : 'ghost'}
          onClick={toggleDeleteFilter}
        >
          Delete Requests
        </Button>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Sort by</span>
          <select
            value={sortBy}
            onChange={changeSortBy}
            className="h-9 rounded-md border bg-background px-2 text-sm"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Button size="sm" variant="outline" onClick={toggleSortOrder}>
            {sortOrder === 'desc' ? 'Newest ↓' : 'Oldest ↑'}
          </Button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : queries.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
            <MessageSquare className="h-8 w-8" />
            <p className="text-sm">No queries found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {queries.map((q) => {
            const del = isDeleteRequest(q);
            return (
              <Card key={q._id} className={del ? 'border-red-200' : ''}>
                <CardContent className="p-5">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{q.name || 'Unknown'}</span>
                      <Badge variant={del ? 'destructive' : 'secondary'}>
                        {del ? 'Delete Request' : 'Query'}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {q.email || '—'}
                      </span>
                      {q.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {q.phone}
                        </span>
                      )}
                      {q.createdAt && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(q.createdAt)}
                        </span>
                      )}
                      {q.userId && <span className="font-mono">uid: {q.userId}</span>}
                    </div>

                    {q.subject && <p className="text-sm font-medium">{q.subject}</p>}

                    <p className="whitespace-pre-wrap break-words rounded-md bg-muted/50 p-3 text-sm">
                      {q.message}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasPrevPage || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasNextPage || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}