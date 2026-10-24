import { AnalyzePageOutput } from "../entities/Task.js";



      export function transformToGlobalWordLayout(inputParts: AnalyzePageOutput["parts"]) {
        const globalWords: AnalyzePageOutput["words"] = [];
        let globalWordCounter = 1;
      
        // Regex to capture spatial attributes and text
        // const tagRegex = /\[word\s+x="([^"]+)"\s+y="([^"]+)"\s+width="([^"]+)"\s+height="([^"]+)"\](.*?)\[\/word\]/g;
        const tagRegex = /\[word\s+([^\]]+)\]([\s\S]*?)\[\/word\]/g;
        const attrRegex = /(\w+)=(?:"([^"]*)"|\\?"([^"\\]*)\\?")/g;

        const updatedParts = inputParts.map((part) => {
          // If content is missing or doesn't contain the tags, return as-is
          if (!part.content || !part.content.includes('[word')) {
            return { ...part };
          }
      
          // Process the content field and replace with global sequential IDs
          let localSeq = 0

          
          const short = part.content.replace(
            tagRegex,
            (_, attrs, wordText) => {

              let match;
              const attributes: Record<string, string> = {};

              while ((match = attrRegex.exec(attrs)) !== null) {
                attributes[match[1]] = match[2];
              }
              
              const currentGlobalId = `${globalWordCounter+(localSeq++)}`;
      
              const x = attributes.x ? parseInt(attributes.x) : undefined
              const y = attributes.y ? parseInt(attributes.y) : undefined
              const width = attributes.width ? parseInt(attributes.width) : 10
              const height = attributes.height ? parseInt(attributes.height) : 10

              // Push the data directly into our global accumulator array
              globalWords.push({
                id: currentGlobalId,
                partId: part.id, // Reference to the parent component
                text: wordText,
                x,
                y,
                width,
                height,
              });
      
              return `[word id="${currentGlobalId}"]${wordText}[/word]`
            }
          );

          localSeq = 0

          const full = part.content.replace(
            tagRegex,
            (_, attrs, wordText) => {
              const currentGlobalId = `${globalWordCounter+(localSeq++)}`;
      
              const attributes: Record<string, string> = {};
              let match;

              while ((match = attrRegex.exec(attrs)) !== null) {
                attributes[match[1]] = match[2];
              }

              const x = attributes.x ? parseInt(attributes.x) : undefined
              const y = attributes.y ? parseInt(attributes.y) : undefined
              const width = attributes.width ? parseInt(attributes.width) : 10
              const height = attributes.height ? parseInt(attributes.height) : 10
      
              return `[word id="${currentGlobalId}" x="${x}" y="${y}" width="${width}" height="${height}"]${wordText}[/word]`
            }
          );

          globalWordCounter += localSeq;
      
          return {
            ...part,
            transformedText: {
              short,
              full
            }
          };
        });
      
        return {
          parts: updatedParts,
          words: globalWords
        };
      }
