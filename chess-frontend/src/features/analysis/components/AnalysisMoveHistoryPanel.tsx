import React, {useEffect, useRef} from 'react';
import {Link} from 'react-router-dom';

import {ReviewControls} from '../../game/components/ReviewControls';
import {getMoveSan} from '../../game/utils/notation';

import type {
    AnalysisNode,
    AnalysisTree,
} from '../types/tree';

import {
    buildAnalysisMoveLine,
    type AnalysisMoveLine,
} from '../utils/analysisMoveLine';
import {getAnalysisPath} from '../utils/analysisTree';

interface AnalysisMoveHistoryPanelProps {
    header: React.ReactNode;
    tree: AnalysisTree;
    selectedNodeId: string;
    isAnalyzing: boolean;
    onSelectNode: (nodeId: string) => void;
}

interface MoveProps {
    tree: AnalysisTree;
    selectedNodeId: string;
    isAnalyzing: boolean;
    onSelectNode: (nodeId: string) => void;
}

// Đường đi từ node đang chọn tới hết nhánh của nó.
const getContinuation = (
    tree: AnalysisTree,
    startNodeId: string,
): AnalysisNode[] => {
    const nodes: AnalysisNode[] = [];
    const visited = new Set<string>([startNodeId]);
    let next = tree.nodes[tree.nodes[startNodeId]?.childIds[0] ?? ''];

    while (next && !visited.has(next.id)) {
        visited.add(next.id);
        nodes.push(next);
        next = tree.nodes[next.childIds[0] ?? ''];
    }

    return nodes;
};

const MoveButton: React.FC<MoveProps & { node: AnalysisNode }> = ({
                                                                      node,
                                                                      tree,
                                                                      selectedNodeId,
                                                                      isAnalyzing,
                                                                      onSelectNode,
                                                                  }) => {
    const parent = tree.nodes[node.parentId ?? ''];
    const isSelected = node.id === selectedNodeId;

    if (!parent || !node.move) {
        return null;
    }

    return (
        <button
            type="button"
            disabled={isAnalyzing}
            aria-current={isSelected ? 'step' : undefined}
            onClick={() => onSelectNode(node.id)}
            className={`
                justify-self-start whitespace-nowrap rounded
                px-2 py-1 text-sm font-semibold transition
                disabled:cursor-wait
                ${isSelected
                ? 'bg-slate-600 text-white'
                : 'text-slate-300 hover:bg-slate-800'}
            `}
        >
            {getMoveSan(
                parent.fen,
                node.move,
                node.inCheck,
                node.gameResult.status === 'CHECKMATE',
            )}
        </button>
    );
};

/** Một nhánh phụ viết liền dòng; nhánh con thụt vào bên dưới. */
const VariationLine: React.FC<MoveProps & { line: AnalysisMoveLine }> = ({
                                                                             line,
                                                                             ...props
                                                                         }) => (
    <div className="flex min-w-0 flex-wrap items-center">
        {line.map(({node, variations}, index) => {
            const isWhiteMove = node.ply % 2 === 1;
            // Đánh lại số khi bắt đầu nhánh hoặc sau khi bị nhánh con ngắt dòng.
            const showNumber = isWhiteMove ||
                index === 0 ||
                line[index - 1].variations.length > 0;

            return (
                <React.Fragment key={node.id}>
                    {showNumber && (
                        <span className="ml-1 text-xs tabular-nums text-slate-500">
                            {Math.ceil(node.ply / 2)}{isWhiteMove ? '.' : '...'}
                        </span>
                    )}

                    <MoveButton node={node} {...props}/>

                    {variations.length > 0 && (
                        <VariationList lines={variations} {...props}/>
                    )}
                </React.Fragment>
            );
        })}
    </div>
);

const VariationList: React.FC<MoveProps & { lines: AnalysisMoveLine[] }> = ({
                                                                                lines,
                                                                                ...props
                                                                            }) => (
    <div className="ml-2 min-w-0 basis-full border-l-2 border-sky-400/40 pl-2">
        {lines.map((line) => (
            <VariationLine key={line[0].node.id} line={line} {...props}/>
        ))}
    </div>
);

export const AnalysisMoveHistoryPanel: React.FC<AnalysisMoveHistoryPanelProps> = ({
                                                                                      header,
                                                                                      tree,
                                                                                      selectedNodeId,
                                                                                      isAnalyzing,
                                                                                      onSelectNode,
                                                                                  }) => {
    const listRef = useRef<HTMLDivElement>(null);

    // Giữ nước đang chọn trong tầm nhìn mà không cuộn cả trang.
    useEffect(() => {
        const list = listRef.current;
        const selected = list?.querySelector<HTMLElement>('[aria-current]');

        if (!list) {
            return;
        }

        if (!selected) {
            list.scrollTo({top: 0});
            return;
        }

        const listBox = list.getBoundingClientRect();
        const box = selected.getBoundingClientRect();

        list.scrollBy({
            top: Math.min(0, box.top - listBox.top) +
                Math.max(0, box.bottom - listBox.bottom),
        });
    }, [selectedNodeId]);

    const firstChildId = tree.nodes[tree.rootNodeId]?.childIds[0];
    const fullLine = firstChildId
        ? buildAnalysisMoveLine(tree, firstChildId, true)
        : [];

    // Nước đi thêm sau khi ván kết thúc được hiển thị như nhánh phụ.
    const extensionStart = fullLine.findIndex(
        (item) => item.node.source === 'VARIATION',
    );
    const mainLine = extensionStart === -1
        ? fullLine
        : fullLine.slice(0, extensionStart);
    const extension = extensionStart === -1
        ? []
        : fullLine.slice(extensionStart);
    const extensionLines = extension.length > 0
        ? [
            [{...extension[0], variations: []}, ...extension.slice(1)],
            ...extension[0].variations,
        ]
        : [];

    // Mỗi hàng gồm nước của Trắng và (nếu có) của Đen.
    const rows: AnalysisMoveLine[] = [];

    for (let index = 0; index < mainLine.length; index += 2) {
        rows.push(mainLine.slice(index, index + 2));
    }

    // Nút điều hướng đi theo nhánh đang chọn.
    const path = getAnalysisPath(tree, selectedNodeId);
    const reviewLine = [...path, ...getContinuation(tree, selectedNodeId)];

    const moveProps = {tree, selectedNodeId, isAnalyzing, onSelectNode};

    return (
        <aside className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl bg-slate-900">
            {header}

            <div
                ref={listRef}
                className="
                    max-h-[320px] min-h-0 flex-1 overflow-y-auto px-2 py-2
                    min-[900px]:max-h-none
                "
            >
                {fullLine.length === 0 && (
                    <p className="p-3 text-center text-sm text-slate-500">
                        No moves yet.
                    </p>
                )}

                <ol>
                    {rows.map((row, rowIndex) => {
                        const variations = row.flatMap((item) => item.variations);

                        return (
                            <li
                                key={row[0].node.id}
                                className="
                                    grid grid-cols-[2.5rem_1fr_1fr] items-center
                                    gap-x-1 rounded px-1 py-0.5 even:bg-slate-800/40
                                "
                            >
                                <span className="text-xs tabular-nums text-slate-500">
                                    {rowIndex + 1}.
                                </span>

                                {row.map(({node}) => (
                                    <MoveButton key={node.id} node={node} {...moveProps}/>
                                ))}

                                {variations.length > 0 && (
                                    <div className="col-span-3 min-w-0 pb-1">
                                        <VariationList lines={variations} {...moveProps}/>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ol>

                {extensionLines.length > 0 && (
                    <div className="mt-1">
                        <VariationList lines={extensionLines} {...moveProps}/>
                    </div>
                )}
            </div>

            <div className="shrink-0 space-y-2 border-t border-slate-800 p-2">
                <ReviewControls
                    currentMoveIndex={path.length - 1}
                    latestMoveIndex={reviewLine.length - 1}
                    disabled={isAnalyzing}
                    onReviewIndex={(index) => onSelectNode(reviewLine[index].id)}
                />

                <Link
                    to="/history"
                    className="
                        block rounded-lg bg-emerald-500 py-2.5 text-center
                        text-sm font-bold text-slate-950 hover:bg-emerald-400
                    "
                >
                    Back to game history
                </Link>
            </div>
        </aside>
    );
};
