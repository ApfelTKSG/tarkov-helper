'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { Handle, Position, type Node, type NodeProps, type NodeTypes } from '@xyflow/react';
import type { taskRewardLabels } from '@/src/domain/task-presentation';
import styles from './TaskGraph.module.css';

export const TaskGraphHoverContext = createContext<{
  hovered: string | null;
  ancestors: Set<string> | null;
}>({
  hovered: null,
  ancestors: null,
});
export type TaskNodeData = {
  label: ReactNode;
  background: string;
  borderColor: string;
  loyaltyLabel: string;
  loyaltyTitle?: string;
  progressLabel: string;
  progressTitle: string;
  requiredLevel?: number;
  rewards?: ReturnType<typeof taskRewardLabels>;
  collector?: boolean;
  favorite?: boolean;
  opacity?: number;
  selected?: boolean;
};
function TaskNode({ id, data }: NodeProps<Node<TaskNodeData>>) {
  const { hovered, ancestors } = useContext(TaskGraphHoverContext);
  return (
    <div
      data-hovered={hovered === id}
      data-selected={data.selected || undefined}
      className={`${styles.taskNode} relative rounded-[10px] border-2 p-[10px] pb-6 text-center text-xs text-slate-100 ${data.collector || data.favorite ? 'ring-2 ring-amber-400/80 ring-offset-2 ring-offset-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.25)]' : ''} ${data.rewards ? 'pt-10' : data.requiredLevel ? 'pt-7' : ''}`}
      style={{
        opacity: data.selected
          ? 1
          : (data.opacity ?? 1) * (ancestors && !ancestors.has(id) ? 0.25 : 1),
        background: data.background,
        borderColor: data.selected || hovered === id ? '#38bdf8' : data.borderColor,
      }}
    >
      <Handle type="target" position={Position.Left} isConnectable={false} />
      {!!data.requiredLevel && (
        <span className="absolute left-2 top-1 text-[10px] text-slate-300">
          レベル {data.requiredLevel}～
        </span>
      )}
      {data.rewards && (
        <span
          className="absolute right-2 top-1 text-right text-[10px] leading-3 text-slate-300"
          title="完了報酬（APIの基本値）"
        >
          <span className="block">{data.rewards.experience}</span>
          <span className="block">{data.rewards.money}</span>
        </span>
      )}
      {data.label}
      {data.progressLabel && (
        <span
          className="absolute bottom-1 left-2 text-[10px] text-slate-300"
          title={data.progressTitle}
        >
          {data.progressLabel}
        </span>
      )}
      <span
        className="absolute bottom-1 right-2 text-[10px] font-semibold text-amber-300"
        title={data.loyaltyTitle}
      >
        {data.loyaltyLabel}
      </span>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  );
}
function FolderFrame() {
  return (
    <div
      aria-hidden="true"
      className="h-full rounded-xl border-2 border-sky-500/40 bg-sky-950/20"
    />
  );
}
export const taskGraphNodeTypes: NodeTypes = { task: TaskNode, folderFrame: FolderFrame };
