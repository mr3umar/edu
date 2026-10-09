
export const calculateBuffers = (buffers: Buffer[]) => {

        return buffers.reduce((total, buffer) => total + buffer.length, 0);
}