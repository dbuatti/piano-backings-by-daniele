import React from 'react';
import { Link } from 'react-router-dom';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider
} from "@/components/ui/tooltip";
import { 
  Calendar, 
  CalendarDays, 
  Check, 
  Clock, 
  CreditCard, 
  DollarSign, 
  FileAudio, 
  Hash, 
  MoreHorizontal, 
  Music, 
  Tag, 
  Trash2, 
  Upload, 
  User, 
  X, 
  Download,
  StickyNote
} from 'lucide-react';
import RequestTableRow from './RequestTableRow';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { exportRequestsToCSV } from '@/utils/csvExport';
import type { BackingRequest } from '@/types/backing-request';

interface RequestsTableProps {
  filteredRequests: BackingRequest[];
  loading: boolean;
  selectedRequests: string[];
  handleSelectAll: () => void;
  handleSelectRequest: (id: string) => void;
  totalCost: number;
  updateStatus: (id: string, status: string) => void;
  uploadTrack: (id: string) => void;
  shareTrack: (id: string) => void;
  openEmailGenerator: (request: BackingRequest) => void;
  openDeleteDialog: (id: string) => void;
  openBatchDeleteDialog: () => void;
  openUploadPlatformsDialog: (id: string) => void;
  onDirectFileUpload: (id: string, file: File) => void;
  clearFilters: () => void;
  onSelectRequest: (id: string) => void;
  selectedRequestId: string | null;
}

const RequestsTable: React.FC<RequestsTableProps> = ({
  filteredRequests,
  loading,
  selectedRequests,
  handleSelectAll,
  handleSelectRequest,
  totalCost,
  updateStatus,
  uploadTrack,
  shareTrack,
  openEmailGenerator,
  openDeleteDialog,
  openBatchDeleteDialog,
  openUploadPlatformsDialog,
  onDirectFileUpload,
  clearFilters,
  onSelectRequest,
  selectedRequestId,
}) => {

  return (
    <Card className="shadow-lg mb-6 bg-white rounded-2xl">
      <CardHeader>
        <CardTitle className="text-2xl text-primary flex items-center justify-between flex-wrap gap-4">
          <span className="flex items-center">
            <FileAudio className="mr-2 h-5 w-5" />
            Backing Requests
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <Button 
              onClick={() => exportRequestsToCSV(filteredRequests)}
              variant="outline"
              className="flex items-center border-primary text-primary"
              size="sm"
              disabled={filteredRequests.length === 0}
            >
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button 
              onClick={handleSelectAll}
              variant="outline"
              className="flex items-center"
              size="sm"
            >
              {selectedRequests.length === filteredRequests.length && filteredRequests.length > 0 ? 'Deselect All' : 'Select All'}
            </Button>
            {selectedRequests.length > 0 && (
              <div className="flex items-center gap-2 bg-secondary px-4 py-2 rounded-lg text-primary border border-primary/20">
                <span className="font-medium">Selected: {selectedRequests.length}</span>
                <span className="font-bold">Total: ${totalCost.toFixed(2)}</span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="default" 
                      className="bg-primary hover:bg-primary/90 flex items-center text-white"
                      size="sm"
                    >
                      <MoreHorizontal className="w-4 h-4 mr-2" />
                      Batch Actions
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => selectedRequests.forEach(id => updateStatus(id, 'in-progress'))}>
                      <Clock className="w-4 h-4 mr-2" /> Mark In Progress
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => selectedRequests.forEach(id => updateStatus(id, 'completed'))}>
                      <Check className="w-4 h-4 mr-2" /> Mark Completed
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={openBatchDeleteDialog} className="text-red-600">
                      <Trash2 className="w-4 h-4 mr-2" /> Delete Selected
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2 p-2" aria-busy="true" aria-live="polite">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 py-3 border-b last:border-0">
                <div className="h-4 w-4 rounded bg-muted animate-pulse" />
                <div className="h-4 w-24 rounded bg-muted animate-pulse" />
                <div className="h-4 w-40 rounded bg-muted animate-pulse" />
                <div className="h-4 w-32 rounded bg-muted animate-pulse" />
                <div className="h-4 w-20 rounded bg-muted animate-pulse ml-auto" />
              </div>
            ))}
            <span className="sr-only">Loading requests…</span>
          </div>
        ) : (
          <div className="border rounded-md overflow-x-auto">
            <Table className="min-w-[1200px]">
              <TableHeader className="bg-primary text-white">
                <TableRow className="hover:bg-primary">
                  <TableHead className="w-[50px] text-white"><input type="checkbox" aria-label="Select all requests" checked={selectedRequests.length === filteredRequests.length && filteredRequests.length > 0} onChange={handleSelectAll} className="h-4 w-4"/></TableHead>
                  <TableHead className="w-[120px] text-white"><div className="flex items-center"><CalendarDays className="w-4 h-4 mr-2" />Date</div></TableHead>
                  <TableHead className="text-white"><div className="flex items-center"><User className="w-4 h-4 mr-2" />Client</div></TableHead>
                  <TableHead className="text-white"><div className="flex items-center"><Music className="w-4 h-4 mr-2" />Song</div></TableHead>
                  <TableHead className="text-white hidden lg:table-cell"><div className="flex items-center"><Tag className="w-4 h-4 mr-2" />Type</div></TableHead>
                  <TableHead className="text-white hidden sm:table-cell"><div className="flex items-center"><Calendar className="w-4 h-4 mr-2" />Delivery</div></TableHead>
                  <TableHead className="text-white"><div className="flex items-center"><Hash className="w-4 h-4 mr-2" />Status</div></TableHead>
                  <TableHead className="text-white hidden lg:table-cell"><div className="flex items-center"><CreditCard className="w-4 h-4 mr-2" />Payment</div></TableHead>
                  <TableHead className="text-white"><div className="flex items-center"><DollarSign className="w-4 h-4 mr-2" />Cost</div></TableHead>
                  <TableHead className="text-white"><div className="flex items-center"><StickyNote className="w-4 h-4 mr-2" />Notes</div></TableHead>
                  <TableHead className="text-right text-white w-[150px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-12">
                      <div className="text-center">
                        <FileAudio className="mx-auto h-16 w-16 text-gray-300" />
                        <h3 className="mt-4 text-lg font-medium text-gray-900">No requests found</h3>
                        <Button onClick={clearFilters} variant="outline" className="mt-4">Clear Filters</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRequests.map((request) => (
                    <RequestTableRow
                      key={request.id}
                      request={request}
                      selectedRequests={selectedRequests}
                      handleSelectRequest={handleSelectRequest}
                      uploadTrack={uploadTrack}
                      openEmailGenerator={openEmailGenerator}
                      openDeleteDialog={openDeleteDialog}
                      openUploadPlatformsDialog={openUploadPlatformsDialog}
                      onDirectFileUpload={onDirectFileUpload}
                      onSelectRequest={onSelectRequest}
                      selectedRequestId={selectedRequestId}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RequestsTable;