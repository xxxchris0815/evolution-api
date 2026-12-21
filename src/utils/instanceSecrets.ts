type SecretRelation = Record<string, unknown> | null | undefined;

function withoutSecret(relation: SecretRelation, secret: string): SecretRelation {
  if (!relation || typeof relation !== 'object') return relation;
  const publicRelation = { ...relation };
  delete publicRelation[secret];
  return publicRelation;
}

/**
 * Remove instance tokens and integration secrets from fetchInstances payloads.
 * Used when AUTHENTICATION_EXPOSE_IN_FETCH_INSTANCES is false.
 */
export function redactInstanceSecrets<T extends Record<string, any>>(instances: T[]): T[] {
  return instances.map((instance) => {
    const publicInstance: Record<string, any> = {
      ...instance,
      Chatwoot: withoutSecret(instance.Chatwoot, 'token'),
      Proxy: withoutSecret(instance.Proxy, 'password'),
      Setting: withoutSecret(instance.Setting, 'wavoipToken'),
    };
    delete publicInstance.token;
    return publicInstance as T;
  });
}
