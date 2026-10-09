import { TaskM } from "../entities/Task.js"

export const findTaskPath = (task: TaskM, tasks: TaskM[]): TaskM[][] => {
        const taskByUid = new Map(tasks.map(t => [t.uid, t]));
    
        const findPaths = (current: TaskM, path: TaskM[]): TaskM[][] => {
            const predecessors = (current.predecessorUids ?? [])
                .map(uid => taskByUid.get(uid))
                .filter((task): task is TaskM => task !== undefined);
    
            if (predecessors.length === 0) {
                return [path];
            }
    
            return predecessors.flatMap(predecessor =>
                findPaths(predecessor, [...path, predecessor])
            );
        };
    
        return findPaths(task, [task]);
    };


    export const findTaskPathBiDir = (task: TaskM, tasks: TaskM[]): TaskM[][] => {
        const successors = new Map<string, TaskM[]>();
    
        for (const t of tasks) {
            for (const predecessorUid of t.predecessorUids ?? []) {
                const list = successors.get(predecessorUid) ?? [];
                list.push(t);
                successors.set(predecessorUid, list);
            }
        }
    
        const findPaths = (current: TaskM, path: TaskM[]): TaskM[][] => {
            const nextTasks = successors.get(current.uid) ?? [];
    
            if (nextTasks.length === 0) {
                return [path];
            }
    
            return nextTasks.flatMap(next =>
                findPaths(next, [...path, next])
            );
        };
    
        return findPaths(task, [task]);
    };
