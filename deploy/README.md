kubectl config get-contexts
kubectl config use-context aws-eks

- to fixed not ready error without auto mode:
aws eks create-addon \
  --cluster-name wonderful-bluegrass-pumpkin \
  --addon-name vpc-cni \
  --region eu-north-1

# Deploy
## Run Auto Deploy:
```
. ./deploy/auto.sh [prod|test]
```

## Or Manually:
npx tsc -p ./packages/server/
npm unlink @dija/taj-data-services
npm i @dija/taj-data-services --save
docker build --no-cache -t registry.digitalocean.com/dija/ob-resturant:gormic-cloud-v0.1 .
docker push registry.digitalocean.com/dija/ob-resturant:gormic-cloud-v0.1
kubectl set image deployment/gormic-core gormic-core=registry.digitalocean.com/dija/ob-resturant:gormic-cloud-v0.1

- Test Image:
docker run registry.digitalocean.com/dija/ob-resturant:gormic-cloud-v0.1
- Accss Image
docker run -it registry.digitalocean.com/dija/ob-resturant:gormic-cloud-v0.1 sh